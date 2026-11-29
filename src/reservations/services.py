from datetime import timedelta

from django.core.exceptions import PermissionDenied, ValidationError
from django.db import transaction

from .models import Maintenance, Reservation, Resource, User


@transaction.atomic
def create_reservation(*, user, resource_id, start):
    if user.role != User.Role.RESIDENT:
        raise PermissionDenied

    if start.minute or start.second or start.microsecond:
        raise ValidationError("Izberi začetek ob polni uri.")

    end = start + timedelta(hours=1)

    #select_for_update() zaklene vrstico vira med preverjanjem kapacitete in shranjevanjem
    resource = Resource.objects.select_for_update().get(pk=resource_id)

    if not resource.is_active:
        raise ValidationError("Ta vir ni aktiven.")

    if Maintenance.objects.filter(
        resource=resource, start__lt=end, end__gt=start
    ).exists():
        raise ValidationError("Vir je v tem terminu v vzdrževanju.")

    active_reservations = Reservation.objects.filter(
        resource=resource,
        status=Reservation.Status.ACTIVE,
        start__lt=end,
        end__gt=start,
    )

    if active_reservations.filter(user=user).exists():
        raise ValidationError("V tem terminu že imaš rezervacijo za ta vir.")

    if active_reservations.count() >= resource.capacity:
        raise ValidationError("Termin je zaseden.")

    return Reservation.objects.create(
        user=user, resource=resource, start=start, end=end
    )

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