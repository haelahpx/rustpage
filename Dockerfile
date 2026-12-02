FROM rust:alpine AS builder
RUN apk add --no-cache musl-dev
WORKDIR /build

# Cache dependencies first
COPY Cargo.toml ./
RUN mkdir src static \
    && echo "fn main() {}" > src/main.rs \
    && touch static/index.html static/app.css static/app.js \
    && CARGO_BUILD_JOBS=2 cargo build --release \
    && rm -rf src static

# Build actual app
COPY src ./src
COPY static ./static
RUN touch src/main.rs \
    && CARGO_BUILD_JOBS=2 cargo build --release

FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata
COPY --from=builder /build/target/release/rustpage /usr/local/bin/rustpage
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1
ENTRYPOINT ["/usr/local/bin/rustpage"]
