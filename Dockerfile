# ================================================================================
# Build stage
# ================================================================================
FROM elixir:1.14-alpine AS build

# Install build dependencies
RUN apk add --no-cache build-base git npm nodejs python3

# Set build environment
ENV MIX_ENV=prod

# Create app directory
WORKDIR /app

# Install hex and rebar
RUN mix local.hex --force && \
    mix local.rebar --force

# Copy mix files first for better caching
COPY mix.exs mix.lock ./

# Install and compile Elixir dependencies
RUN mix deps.get --only $MIX_ENV && \
    mix deps.compile

# Copy configuration files
COPY config config

# Compile the application (without assets first)
RUN mix compile

# ================================================================================
# Assets build stage
# ================================================================================
FROM node:18-alpine AS assets

WORKDIR /app

# Copy package files
COPY assets/package.json assets/package-lock.json ./assets/

# Install Node dependencies
WORKDIR /app/assets
RUN npm ci --progress=false --no-audit --loglevel=error

# Copy all assets
COPY assets ./

# Build JavaScript bundle with minification
RUN npm run build:prod

# ================================================================================
# Final build stage
# ================================================================================
FROM elixir:1.14-alpine AS final-build

# Install build dependencies
RUN apk add --no-cache build-base git npm nodejs

# Set build environment
ENV MIX_ENV=prod

WORKDIR /app

# Copy everything from the build stage
COPY --from=build /app /app

# Copy built assets from assets stage
COPY --from=assets /app/assets/js/app.bundle.js ./assets/js/
COPY --from=assets /app/assets/node_modules ./assets/node_modules

# Copy source code and other necessary files
COPY lib lib
COPY priv priv
COPY assets/css assets/css
COPY assets/ts assets/ts
COPY assets/tailwind.config.js assets/
COPY assets/vendor assets/vendor

# Install hex and rebar (needed for mix tasks)
RUN mix local.hex --force && \
    mix local.rebar --force

# Run assets deployment (Tailwind CSS compilation)
RUN mix assets.deploy

RUN mix phx.digest

# Force update of priv directory in _build by removing the old one and recompiling
RUN rm -rf _build/prod/lib/gantt_phoenix/priv && mix compile

# Build the release
RUN mix release

# ================================================================================
# Runtime stage
# ================================================================================
FROM alpine:3.18 AS runtime

# Install runtime dependencies
RUN apk add --no-cache libstdc++ openssl ncurses-libs

# Set runtime environment
ENV MIX_ENV=prod
ENV PHX_SERVER=true

# Create app user
RUN adduser -D -h /app app

# Copy release from build stage
WORKDIR /app
COPY --from=final-build --chown=app:app /app/_build/prod/rel/gantt_phoenix ./

# Copy static assets
COPY --from=final-build --chown=app:app /app/priv/static ./priv/static

# Switch to app user
USER app

# Expose port
EXPOSE 4000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD nc -z localhost 4000 || exit 1

# Run the release
CMD ["bin/gantt_phoenix", "start"]