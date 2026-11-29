from django.contrib.auth.decorators import login_required
from django.shortcuts import render

from .models import Resource


@login_required(login_url="resident-login")
def resource_list(request):
    resources = Resource.objects.filter(is_active=True).order_by("name")
    return render(
        request, "reservations/resource_list.html", {"resources": resources}
    )