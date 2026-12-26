import logging

from django.db import connection, DatabaseError
from django.http import JsonResponse
from django.views.decorators.http import require_GET

logger = logging.getLogger(__name__)


@require_GET
def health_check(request):
    # Preverimo povezavo s podatkovno bazo
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")

    except DatabaseError:
        logger.exception("Preverjanje povezave s podatkovno bazo ni uspelo")

        return JsonResponse(
            {"status": "unhealthy"},
            status=503,
        )

    # Aplikacija in podatkovna baza delujeta
    return JsonResponse(
        {"status": "healthy"},
        status=200,
    )