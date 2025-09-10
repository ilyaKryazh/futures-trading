# Use Node.js 18 Alpine as base image
FROM node:lts

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

RUN npm install

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Expose port
EXPOSE 8001

# Start the application
CMD ["npm", "run", "dev:watch"]
