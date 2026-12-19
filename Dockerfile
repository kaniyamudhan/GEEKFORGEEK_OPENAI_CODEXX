FROM node:22-bookworm-slim AS ui
WORKDIR /src
COPY package*.json tsconfig.json ./
RUN npm ci
COPY apps/web apps/web
RUN npm run build
FROM python:3.12-slim
WORKDIR /src
RUN pip install --no-cache-dir uv==0.12.18
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen && mkdir local-data && chown 10001:10001 local-data
COPY apps/api apps/api
COPY --from=ui /src/apps/web/dist apps/web/dist
USER 10001:10001
CMD [".venv/bin/python","-m","uvicorn","apps.api.main:app","--host","0.0.0.0","--port","8173"]
