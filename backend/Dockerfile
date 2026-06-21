# Build stage
FROM gradle:8.8-jdk21-alpine AS build
WORKDIR /app

# Kopiujemy pliki backendu
COPY backend/build.gradle.kts backend/settings.gradle.kts ./
COPY backend/src ./src

# Budujemy aplikację
RUN gradle bootJar --no-daemon -x test

# Runtime stage
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN mkdir -p /app/uploads
COPY --from=build /app/build/libs/music-story-ai-backend.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]