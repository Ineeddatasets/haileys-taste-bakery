# The FastAPI backend. Built and run by deploy/docker-compose.yml, or on its
# own against any MySQL server:
#
#   docker build -t haileys-api backend
#   docker run -p 8000:8000 -e DATABASE_URL=... -e JWT_SECRET=... haileys-api

FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY app ./app

# Run as an ordinary user, not root.
RUN useradd --create-home --uid 10001 bakery
USER bakery

ENV ENVIRONMENT=production \
    WEB_CONCURRENCY=2

# Hosts such as Render say which port to use in PORT; 8000 otherwise.
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=3 \
  CMD python -c "import os, sys, urllib.request; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:' + os.environ.get('PORT', '8000') + '/health', timeout=4).status == 200 else 1)"

# Prepare the database once, then hand over to the workers. --proxy-headers
# lets the sign-in limit see each visitor's address behind nginx.
CMD ["sh", "-c", "python -m app.prestart && exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers ${WEB_CONCURRENCY} --proxy-headers --forwarded-allow-ips='*'"]
