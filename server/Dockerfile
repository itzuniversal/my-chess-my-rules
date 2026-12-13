# Engine server for My Chess My Rules: official Stockfish 19 + a tiny Node web server.
FROM node:20-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends curl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# Official Stockfish 19 release for 64-bit Linux ("universal" picks the fastest code for the CPU it runs on).
ARG SF_URL=https://github.com/official-stockfish/Stockfish/releases/download/sf_19/stockfish-linux-x86-64-universal.tar.gz
RUN mkdir -p /opt/stockfish \
 && curl -fsSL "$SF_URL" | tar -xz -C /opt/stockfish \
 && BIN="$(find /opt/stockfish -type f -name 'stockfish*' ! -name '*.*' -perm -u+x | head -n1)" \
 && if [ -z "$BIN" ]; then BIN="$(find /opt/stockfish -type f -name 'stockfish*' ! -name '*.*' | head -n1)"; fi \
 && test -n "$BIN" && chmod +x "$BIN" && ln -s "$BIN" /usr/local/bin/stockfish \
 && echo quit | stockfish | head -n 1

WORKDIR /app
COPY server.js .
ENV PORT=8080 STOCKFISH_PATH=/usr/local/bin/stockfish
EXPOSE 8080
USER node
CMD ["node", "server.js"]
