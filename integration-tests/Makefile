# load variables from .env if it exists
ifneq (,$(wildcard .env))
	include .env 
	# this will override any variables defined in the Makefile
	# but not the environment variables
endif


.PHONY: help
help:
	@echo "Available commands:"
	@echo "  make up     - Run the API and DB in the for manual testing"
	@echo "  make test   - Spin up API/DB, execute Postman tests, save logs, and tear down"


.PHONY: up
up:
	docker compose --file docker-compose.yml --file docker-compose.dev.yml up \
		--build \
		--force-recreate \
		--remove-orphans \
		db api


.PHONY: test
test:
	@echo "1. Starting API and Database in the background..."
	docker compose --file docker-compose.yml up \
		--build \
		--force-recreate \
		--remove-orphans \
		--detach \
		db api

	@echo "2. Running Postman tests with Newman..."
	-docker compose --file docker-compose.yml up newman
		
	@echo "3. Saving API logs..."
	mkdir -p logs
	docker compose logs --no-log-prefix --no-color api > logs/api-container.logs
	
	@echo "4. Tearing down containers..."
	docker compose down --remove-orphans --timeout 10
