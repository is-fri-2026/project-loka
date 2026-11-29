from datetime import date, datetime, time, timedelta

from django.utils import timezone

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError, PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Resource, Reservation, User, Maintenance
from .serializers import ResourceSerializer, ReservationSerializer
from .permissions import IsManagerOrReadOnly
from .services import create_reservation, cancel_reservation
from rest_framework.exceptions import NotFound

class ResourceViewSet(viewsets.ModelViewSet):
    queryset = Resource.objects.all()
    serializer_class = ResourceSerializer
    permission_classes = [IsManagerOrReadOnly]
    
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

        slots = []

        for hour in range(24):
            start = timezone.make_aware(
                datetime.combine(selected_date, time(hour=hour))
            )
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
                resource.is_active
                and not maintenance
                and not already_reserved
                and reservation_count < resource.capacity
            )

            slots.append({
                "start": start.isoformat(),
                "end": end.isoformat(),
                "available": available,
            })

        return Response({
            "resource": resource.id,
            "date": selected_date.isoformat(),
            "slots": slots,
        })


class ReservationViewSet(viewsets.ModelViewSet):
    serializer_class = ReservationSerializer
    permission_classes = [IsAuthenticated]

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
        resource_id = request.data.get("resource")
        start = request.data.get("start")

        if not resource_id or not start:
            raise ValidationError(
                "Podati moraš vir in začetek rezervacije."
            )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            reservation = create_reservation(
                user=request.user,
                resource_id=resource_id,
                start=serializer.validated_data["start"],
            )
        except PermissionDenied:
            raise PermissionDenied()
        except Exception as error:
            from django.core.exceptions import ValidationError as DjangoValidationError
            if isinstance(error, DjangoValidationError):
                raise ValidationError(error.messages)
            raise

        output = self.get_serializer(reservation)
        return Response(output.data, status=201)
    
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

