from django.contrib.auth.decorators import login_required
from django.shortcuts import get_object_or_404, redirect, render

from .models import Resource

from django.contrib import messages
from django.core.exceptions import PermissionDenied, ValidationError


from .models import Resource, User
from .services import create_reservation
from .web_forms import ReservationForm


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