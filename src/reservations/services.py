from datetime import timedelta, timezone as dt_timezone
import resource
from tracemalloc import start

from django.core.exceptions import PermissionDenied, ValidationError
from django.db import transaction

from .models import Maintenance, Reservation, Resource, User

from django.utils import timezone



def _validate_reservation(*, user, resource, start, exclude_id=None):
    # Preverimo veljavnost začetnega termina
    if start.minute or start.second or start.microsecond:
        raise ValidationError("Izberi začetek ob polni uri.")

    # Pretvorimo začetek termina v UTC
    start = start.astimezone(dt_timezone.utc)

    # Preprečimo rezervacije v preteklosti
    if start < timezone.now():
        raise ValidationError(
            "Termina v preteklosti ni mogoče rezervirati."
        )

    # Konec izračunamo v UTC, da rezervacija vedno traja 60 minut
    end = start + timedelta(hours=1)

    # Preverimo, ali je vir aktiven
    if not resource.is_active:
        raise ValidationError("Ta vir ni aktiven.")

    # Preverimo obdobja vzdrževanja
    if Maintenance.objects.filter(
        resource=resource,
        start__lt=end,
        end__gt=start,
    ).exists():
        raise ValidationError("Vir je v tem terminu v vzdrževanju.")

    # Poiščemo aktivne rezervacije, ki se prekrivajo s terminom
    active_reservations = Reservation.objects.filter(
        resource=resource,
        status=Reservation.Status.ACTIVE,
        start__lt=end,
        end__gt=start,
    )

    # Pri urejanju izločimo rezervacijo, ki jo spreminjamo
    if exclude_id is not None:
        active_reservations = active_reservations.exclude(
            pk=exclude_id
        )

    # Preprečimo podvojene rezervacije
    if active_reservations.filter(user=user).exists():
        raise ValidationError(
            "V tem terminu že imaš rezervacijo za ta vir."
        )

    # Preverimo kapaciteto vira
    if active_reservations.count() >= resource.capacity:
        raise ValidationError("Termin je zaseden.")

    return end

@transaction.atomic
def create_reservation(*, user, resource_id, start):
    if user.role != User.Role.RESIDENT:
        raise PermissionDenied

    # Zaklenemo vrstico vira med preverjanjem in shranjevanjem
    resource = Resource.objects.select_for_update().get(
        pk=resource_id
    )

    end = _validate_reservation(
        user=user,
        resource=resource,
        start=start,
    )

    return Reservation.objects.create(
        user=user,
        resource=resource,
        start=start,
        end=end,
    )

@transaction.atomic
def update_reservation(
    *, user, reservation_id, resource_id=None, start=None
):
    # Zaklenemo rezervacijo med urejanjem
    reservation = Reservation.objects.select_for_update().get(
        pk=reservation_id
    )

    if reservation.start.astimezone(dt_timezone.utc) <= timezone.now():
        raise ValidationError(
            "Rezervacija se je že začela."
        )
    
    # Stanovalec lahko ureja samo svoje rezervacije
    if user.role == User.Role.RESIDENT:
        if reservation.user_id != user.id:
            raise PermissionDenied
    elif user.role != User.Role.MANAGER:
        raise PermissionDenied

    # Preklicanih rezervacij ni mogoče urejati
    if reservation.status != Reservation.Status.ACTIVE:
        raise ValidationError(
            "Urejati je mogoče samo aktivne rezervacije."
        )

    # Rezervacije, ki so se že začele, ni mogoče urejati
    if reservation.start <= timezone.now():
        raise ValidationError(
            "Rezervacija se je že začela."
        )

    # Če podatek ni podan, ohranimo obstoječo vrednost
    if resource_id is None:
        resource_id = reservation.resource_id

    if start is None:
        start = reservation.start

    # Zaklenemo ciljni vir med preverjanjem in shranjevanjem
    resource = Resource.objects.select_for_update().get(
        pk=resource_id
    )

    # Preverimo poslovna pravila za novi termin
    end = _validate_reservation(
        user=reservation.user,
        resource=resource,
        start=start,
        exclude_id=reservation.id,
    )

    # Shranimo spremenjene podatke rezervacije
    reservation.resource = resource
    reservation.start = start
    reservation.end = end

    reservation.save(
        update_fields=["resource", "start", "end"]
    )

    return reservation


def cancel_reservation(*, user, reservation_id):
    if user.role == User.Role.RESIDENT:
        reservation = Reservation.objects.get(
            pk=reservation_id,
            user=user,
        )

    elif user.role == User.Role.MANAGER:
        reservation = Reservation.objects.get(
            pk=reservation_id,
        )

    else:
        raise PermissionDenied

    Reservation.objects.filter(
        pk=reservation.pk,
        status=Reservation.Status.ACTIVE,
    ).update(status=Reservation.Status.CANCELLED)