from django.contrib.auth.decorators import login_required
from django.shortcuts import get_object_or_404, redirect, render

from .models import Resource

from django.contrib import messages
from django.core.exceptions import PermissionDenied, ValidationError


from .models import Reservation, Resource, User
from .services import create_reservation, cancel_reservation
from .web_forms import ReservationForm

from django.http import Http404
from django.views.decorators.http import require_POST


@login_required(login_url="resident-login")
def resource_list(request):
    resources = Resource.objects.filter(is_active=True).order_by("name")
    return render(
        request, "reservations/resource_list.html", {"resources": resources}
    )

@login_required(login_url="resident-login")
def reserve_resource(request, resource_id):
    if request.user.role != User.Role.RESIDENT:
        raise PermissionDenied

    resource = get_object_or_404(Resource, pk=resource_id, is_active=True)
    form = ReservationForm(request.POST if request.method == "POST" else None)

    if request.method == "POST" and form.is_valid():
        try:
            create_reservation(
                user=request.user,
                resource_id=resource.pk,
                start=form.cleaned_data["start"],
            )
        except ValidationError as error:
            form.add_error(None, error)
        else:
            messages.success(request, "Rezervacija je shranjena.")
            return redirect("resource-list")

    return render(
        request,
        "reservations/reserve_resource.html",
        {"form": form, "resource": resource},
    )

@login_required(login_url="resident-login")
def my_reservations(request):
    if request.user.role != User.Role.RESIDENT:
        raise PermissionDenied

    reservations = (
        #strežnik vrne samo rezervacije prijavljenega stanovalca
        Reservation.objects.filter(user=request.user)
        .select_related("resource")
        .order_by("-start")
    )
    return render(
        request,
        "reservations/my_reservations.html",
        {"reservations": reservations},
    )

@login_required(login_url="resident-login")
@require_POST
def cancel_my_reservation(request, reservation_id):
    try:
        cancel_reservation(user=request.user, reservation_id=reservation_id)
    except Reservation.DoesNotExist as error:
        raise Http404 from error

    return redirect("my-reservations")