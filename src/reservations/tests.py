from django.test import SimpleTestCase

from .models import Resource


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
