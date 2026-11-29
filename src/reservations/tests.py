from django.test import SimpleTestCase

from .models import Resource
from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from .models import User, Resource, Reservation
from .services import cancel_reservation


class ResourceTests(SimpleTestCase):
    def test_string_representation_is_resource_name(self):
        resource = Resource(name="Pralni stroj")

        self.assertEqual(str(resource), "Pralni stroj")

    def test_resource_has_capacity_one_by_default(self):
        resource = Resource(name="Pralni stroj")

        self.assertEqual(resource.capacity, 1)

    def test_resource_is_active_by_default(self):
        resource = Resource(name="Pralni stroj")

        self.assertTrue(resource.is_active)
        
class ReservationCancellationTests(TestCase):

    def setUp(self):
        # Ustvarimo stanovalca
        self.resident1 = User.objects.create_user(
            username="stanovalec1",
            email="stanovalec1@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        # Ustvarimo drugega stanovalca
        self.resident2 = User.objects.create_user(
            username="stanovalec2",
            email="stanovalec2@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        # Ustvarimo upravitelja
        self.manager = User.objects.create_user(
            username="upravitelj",
            email="upravitelj@test.si",
            password="Test123!",
            role=User.Role.MANAGER,
        )

        # Ustvarimo vir
        self.resource = Resource.objects.create(
            name="Pralni stroj",
            resource_type="WASHING_MACHINE",
            location="Pritličje",
            capacity=1,
        )

        # Ustvarimo rezervacijo drugega stanovalca
        start = timezone.now() + timedelta(days=1)

        self.reservation = Reservation.objects.create(
            user=self.resident2,
            resource=self.resource,
            start=start,
            end=start + timedelta(hours=1),
            status=Reservation.Status.ACTIVE,
        )

    def test_resident_can_cancel_own_reservation(self):
        cancel_reservation(
            user=self.resident2,
            reservation_id=self.reservation.id,
        )

        self.reservation.refresh_from_db()

        self.assertEqual(
            self.reservation.status,
            Reservation.Status.CANCELLED,
        )

    def test_resident_cannot_cancel_other_residents_reservation(self):
        with self.assertRaises(Reservation.DoesNotExist):
            cancel_reservation(
                user=self.resident1,
                reservation_id=self.reservation.id,
            )

    def test_manager_can_cancel_other_residents_reservation(self):
        cancel_reservation(
            user=self.manager,
            reservation_id=self.reservation.id,
        )

        self.reservation.refresh_from_db()

        self.assertEqual(
            self.reservation.status,
            Reservation.Status.CANCELLED,
        )
