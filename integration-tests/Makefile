# load variables from .env if it exists
ifneq (,$(wildcard .env))
    include .env 
    # this will override any variables defined in the Makefile
    # but not the environment variables
endif

.PHONY: help
help: ## Show this help message
	@echo "======================================================================"
	@echo "                 Integration & E2E Testing Commands                   "
	@echo "======================================================================"
	@echo "Usage: make [target]"
	@echo ""
	@echo "Targets:"
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  \033[36m%-30s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)
	@echo "======================================================================"


.PHONY: up
up: ## Run the API and DB for manual testing
	docker compose --file docker-compose.yml --file docker-compose.dev.yml up \
		--build \
		--force-recreate \
		--remove-orphans \
		db api


.PHONY: test
test: ## Spin up API/DB, execute Postman tests, save logs, and tear down
	@echo "1. Starting API and Database in the background..."
	docker compose --file docker-compose.yml up \
		--build \
		--force-recreate \
		--remove-orphans \
		--detach \
		db api
	@echo "2. Running Postman tests with Newman..."
	-docker compose --file docker-compose.yml up newman
	EXIT_CODE=$$?
	@echo "3. Saving API logs..."
	mkdir -p logs
	docker compose logs --no-log-prefix --no-color api > logs/api-container.logs
	@echo "4. Tearing down containers..."
	docker compose down --remove-orphans --timeout 10
	exit $$EXIT_CODE