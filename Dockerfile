# ===== STAGE 1: Build =====
FROM node:20-alpine AS builder

# Install dependencies needed for Prisma
RUN apk add --no-cache openssl

WORKDIR /app

# Copy dependency files (Yarn specific)
COPY package.json yarn.lock ./
COPY prisma ./prisma/

# Install ALL dependencies
RUN yarn install --frozen-lockfile

# Copy source code
COPY . .

# Generate Prisma client
RUN yarn prisma generate

# Build TypeScript to JavaScript
RUN yarn build

# ===== STAGE 2: Production =====
FROM node:20-alpine

# Install dependencies needed for Prisma
RUN apk add --no-cache openssl

WORKDIR /app

# Copy package files
COPY package.json yarn.lock ./

# Install ONLY production dependencies
RUN yarn install --frozen-lockfile --production && yarn cache clean

# Copy built app from builder stage
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma

# CUSTOM
COPY prisma.config.ts ./

# Copy entrypoint script
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

# Create non-root user and switch to it
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001
USER nodejs

EXPOSE 3000

CMD ["./docker-entrypoint.sh"]