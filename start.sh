#!/bin/sh

# Prekinemo izvajanje skripte, če kateri od ukazov ne uspe
set -e

# Izvedemo migracije podatkovne baze
echo "Izvajanje migracij podatkovne baze ..."
python src/manage.py migrate --noinput

# Po potrebi inicializiramo demonstracijske podatke
if [ "${SEED_DEMO:-False}" = "True" ]; then
    echo "Inicializacija demonstracijskih podatkov ..."
    python src/manage.py seed_demo
fi

# Zberemo statične datoteke
echo "Zbiranje statičnih datotek ..."
python src/manage.py collectstatic --noinput

# Zaženemo produkcijski spletni strežnik
echo "Zagon Gunicorna ..."
exec gunicorn config.wsgi:application \
    --chdir src \
    --bind "0.0.0.0:${PORT:-8080}" \
    --workers 2 \
    --access-logfile - \
    --error-logfile -