# Build stage
FROM maven:3.9.9-eclipse-temurin-17-alpine AS build
WORKDIR /workspace

COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -q package -DskipTests

# Runtime stage (tuned for 512 MB free-tier containers such as Render)
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

RUN addgroup -S famora && adduser -S famora -G famora
COPY --from=build /workspace/target/famora-backend-*.jar app.jar
RUN chown famora:famora /app/app.jar
USER famora:famora

EXPOSE 8080
ENV JAVA_TOOL_OPTIONS="-XX:+UseSerialGC -Xms128m -Xmx320m -XX:MaxMetaspaceSize=128m"

ENTRYPOINT ["java", "-jar", "/app/app.jar"]

