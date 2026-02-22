FROM alpine:latest

# Install dependencies
RUN apk add --no-cache \
    ca-certificates \
    unzip \
    wget

# Download and install PocketBase
ARG PB_VERSION=0.36.3
RUN wget https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip \
    && unzip pocketbase_${PB_VERSION}_linux_amd64.zip \
    && chmod +x /pocketbase \
    && rm pocketbase_${PB_VERSION}_linux_amd64.zip

# Create non-root user
RUN addgroup -g 1000 pocketbase \
    && adduser -D -u 1000 -G pocketbase pocketbase

# Switch to non-root user
USER pocketbase

# Expose the PocketBase port
EXPOSE 8090

# Start PocketBase
ENTRYPOINT ["/pocketbase", "serve", "--http=0.0.0.0:8090"]