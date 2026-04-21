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
	@echo "1 & 2. Spinning up everything and running tests..."
	@# Concatenamos TODO con ';' y '\' para que corra en la misma sesión de terminal.
	@# No usamos el '-' inicial para que Make atrape el error al final de la ejecución.
	docker compose --file docker-compose.yml up \
		--build \
		--force-recreate \
		--remove-orphans \
		--abort-on-container-exit \
		--exit-code-from newman; \
	EXIT_CODE=$$?; \
	echo "3. Saving API logs..."; \
	mkdir -p logs; \
	docker compose logs --no-log-prefix --no-color api > logs/api-container.logs; \
	echo "4. Tearing down containers..."; \
	docker compose down --remove-orphans --timeout 10; \
	echo "5. Exit code from Newman: $$EXIT_CODE"; \
	exit $$EXIT_CODE