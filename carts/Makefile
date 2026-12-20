# load variables from .env if it exists
ifneq (,$(wildcard .env))
    include .env 
    # this will override any variables defined in the Makefile
    # but not the environment variables
endif

HOST ?= 0.0.0.0
PORT ?= 8080
LOG_CONFIG := log_config.yml
APP_MODULE := app.main:app

.PHONY: help
help: ## Show this help message
	@echo "======================================================================"
	@echo "                        Bazaar API Commands                           "
	@echo "======================================================================"
	@echo "Usage: make [target]"
	@echo ""
	@echo "Targets:"
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  \033[36m%-30s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)
	@echo "======================================================================"


.PHONY: install-requirements-dev
install-requirements-dev: install-requirements ## Install development and production dependencies
	pip install -r requirements-dev.txt

	pre-commit install
	pre-commit install --hook-type commit-msg
	pre-commit install-hooks


.PHONY: install-requirements
install-requirements: ## Install production dependencies
	pip install --upgrade pip
	pip install -r requirements.txt


.PHONY: run-dev
run-dev: migrate ## Run the application in development mode with auto-reload (runs migrations first)
	uvicorn $(APP_MODULE) \
		--log-config $(LOG_CONFIG) \
		--host $(HOST) \
		--port $(PORT) \
		--reload


.PHONY: run
run: ## Run the application in production mode
	uvicorn $(APP_MODULE) \
		--log-config $(LOG_CONFIG) \
		--host $(HOST) \
		--port $(PORT)


.PHONY: openapi
openapi: ## Generate OpenAPI schema (openapi.generated.json)
	ENV=local python -c "from app.main import app; import json; print(json.dumps(app.openapi(), indent=2, ensure_ascii=False))" > openapi.generated.json


.PHONY: migrate
migrate: ## Apply pending database migrations
	pymongo-migrate migrate -u "$(MONGO_URI)" -d "$(MONGO_DB)" -m migrations


.PHONY: migrate-status
migrate-status: ## Show migration status (which are applied / pending)
	pymongo-migrate show -u "$(MONGO_URI)" -d "$(MONGO_DB)" -m migrations


.PHONY: migrate-new
migrate-new: ## Generate a new migration file (use NAME=description)
	pymongo-migrate generate -u "$(MONGO_URI)" -d "$(MONGO_DB)" -m migrations $(NAME)


.PHONY: check-formatting
check-formatting: ## Check code formatting using Ruff
	ruff format --check .


.PHONY: check-linting
check-linting: ## Check for code style and bugs using Ruff
	ruff check .


.PHONY: check-typing
check-typing: ## Run static type checking using Mypy
	mypy --install-types --non-interactive .


.PHONY: check
check: check-formatting check-linting check-typing ## Run all code quality checks


.PHONY: test
test: ## Run the test suite with coverage
	pytest \
		--verbose \
		--cov=app \
		--cov-fail-under=70 \
		--cov-report=term-missing


.PHONY: clean
clean: ## Clean up logs, cache directories, and compiled files
	@echo "Cleaning up directories..."
	find . -type d -name '.mypy_cache' -exec rm -r {} +
	find . -type d -name '__pycache__' -exec rm -r {} +
	find . -type d -name '.pytest_cache' -exec rm -r {} +
	@echo "Cleaning up files..."
	find . -type f -name '.coverage' -exec rm {} +
	find . -type f -name '*.py[co]' -delete
	find ./integration-tests -type f -name '*.xml' -exec rm {} +
	find ./tests -type f -name '*.xml' -exec rm {} +


.PHONY: docs
docs: ## Genera el archivo estático openapi.json a partir del código
	PYTHONPATH=. python scripts/export_openapi.py