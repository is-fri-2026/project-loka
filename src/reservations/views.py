from datetime import date, datetime, time, timedelta, timezone as dt_timezone

from django.utils import timezone
from django.core.exceptions import ValidationError as DjangoValidationError

from rest_framework import viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Resource, Reservation, User, Maintenance
from .serializers import ResourceSerializer, ReservationSerializer, UserSerializer
from .permissions import IsManagerOrReadOnly
from .services import (
    create_reservation,
    update_reservation,
    cancel_reservation,
)
from rest_framework.exceptions import NotFound

from rest_framework import status
from rest_framework.reverse import reverse


class ResourceViewSet(viewsets.ModelViewSet):
    queryset = Resource.objects.all()
    serializer_class = ResourceSerializer
    permission_classes = [IsManagerOrReadOnly]

    def create(self, request, *args, **kwargs):
        # Preverimo vhodne podatke
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Shranimo nov vir
        self.perform_create(serializer)

        # Pripravimo naslov ustvarjenega vira
        location = reverse(
            "resource-detail",
            kwargs={"pk": serializer.instance.id},
            request=request,
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
            headers={"Location": location},
        )
    
    @action(detail=True, methods=["get"], url_path="availability")
    def availability(self, request, pk=None):
        resource = self.get_object()

        selected_date = request.query_params.get("date")

        if not selected_date:
            raise ValidationError(
                "Parameter date je obvezen (YYYY-MM-DD)."
            )

        try:
            selected_date = date.fromisoformat(selected_date)
        except ValueError:
            raise ValidationError(
                "Datum mora biti v obliki YYYY-MM-DD."
            )

        # Pridobimo trenutni čas
        now = timezone.now()

        # Določimo začetek in konec izbranega dneva v lokalnem času
        local_start = timezone.make_aware(
            datetime.combine(selected_date, time.min)
        )

        local_end = timezone.make_aware(
            datetime.combine(
                selected_date + timedelta(days=1),
                time.min,
            )
        )

        # Meje dneva pretvorimo v UTC
        start = local_start.astimezone(dt_timezone.utc)
        day_end = local_end.astimezone(dt_timezone.utc)

        slots = []

        # Generiramo enourne termine do konca izbranega dneva
        while start < day_end:
            end = start + timedelta(hours=1)

            active_reservations = Reservation.objects.filter(
                resource=resource,
                status=Reservation.Status.ACTIVE,
                start__lt=end,
                end__gt=start,
            )

            reservation_count = active_reservations.count()

            maintenance = Maintenance.objects.filter(
                resource=resource,
                start__lt=end,
                end__gt=start,
            ).exists()

            already_reserved = (
                request.user.is_authenticated
                and active_reservations.filter(user=request.user).exists()
            )

            available = (
                start >= now
                and resource.is_active
                and not maintenance
                and not already_reserved
                and reservation_count < resource.capacity
            )

            # Termine odjemalcu vrnemo v lokalnem časovnem pasu
            slots.append({
                "start": timezone.localtime(start).isoformat(),
                "end": timezone.localtime(end).isoformat(),
                "available": available,
            })

            # Premaknemo se na naslednji termin
            start = end

        return Response({
            "resource": resource.id,
            "date": selected_date.isoformat(),
            "slots": slots,
        })


class ReservationViewSet(viewsets.ModelViewSet):
    serializer_class = ReservationSerializer
    permission_classes = [IsAuthenticated]

    # Rezervacije prekličemo, namesto da jih fizično izbrišemo
    http_method_names = [
        "get", "post", "put", "patch", "head", "options"
    ]

    def get_queryset(self):
        user = self.request.user

        if user.role == User.Role.MANAGER:
            return Reservation.objects.all().select_related(
                "user", "resource"
            )

        return Reservation.objects.filter(
            user=user
        ).select_related("resource")

    def create(self, request, *args, **kwargs):
        # Preverimo vhodne podatke
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            # Ustvarimo rezervacijo prek poslovne logike
            reservation = create_reservation(
                user=request.user,
                resource_id=serializer.validated_data["resource"].id,
                start=serializer.validated_data["start"],
            )

        except DjangoValidationError as error:
            raise ValidationError(error.messages)

        except Resource.DoesNotExist:
            raise NotFound("Vir ne obstaja.")

        # Pripravimo podatke ustvarjene rezervacije
        output = self.get_serializer(reservation)

        # Pripravimo naslov ustvarjene rezervacije
        location = reverse(
            "reservation-detail",
            kwargs={"pk": reservation.id},
            request=request,
        )

        return Response(
            output.data,
            status=status.HTTP_201_CREATED,
            headers={"Location": location},
        )


    def update(self, request, *args, **kwargs):
        # Preverimo, ali gre za delno urejanje rezervacije
        partial = kwargs.pop("partial", False)

        # Pridobimo rezervacijo glede na dovoljenja uporabnika
        reservation = self.get_object()

        # Preverimo vhodne podatke
        serializer = self.get_serializer(
            reservation,
            data=request.data,
            partial=partial,
        )
        serializer.is_valid(raise_exception=True)

        resource = serializer.validated_data.get("resource")
        start = serializer.validated_data.get("start")

        try:
            # Urejanje izvedemo prek poslovne logike
            reservation = update_reservation(
                user=request.user,
                reservation_id=reservation.id,
                resource_id=resource.id if resource is not None else None,
                start=start,
            )

        except DjangoValidationError as error:
            raise ValidationError(error.messages)

        except Reservation.DoesNotExist:
            raise NotFound("Rezervacija ne obstaja.")

        except Resource.DoesNotExist:
            raise NotFound("Vir ne obstaja.")

        # Vrnemo posodobljeno rezervacijo
        output = self.get_serializer(reservation)
        return Response(output.data, status=200)
    
    @action(detail=True, methods=["post"], url_path="cancel")
    def cancel(self, request, pk=None):
        reservation = self.get_object()

        try:
            cancel_reservation(
                user=request.user,
                reservation_id=reservation.id,
            )
        except Reservation.DoesNotExist:
            raise NotFound("Rezervacija ne obstaja.")

        reservation.refresh_from_db()

        serializer = self.get_serializer(reservation)
        return Response(serializer.data)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def current_user(request):
    # Vrnemo podatke trenutno prijavljenega uporabnika
    serializer = UserSerializer(request.user)
    return Response(serializer.data)