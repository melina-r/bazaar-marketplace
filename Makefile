# load variables from .env if it exists
ifneq (,$(wildcard .env))
	include .env 
	# this will override any variables defined in the Makefile
	# but not the environment variables
endif

HOST ?= 0.0.0.0
PORT ?= 8080
APP_MODULE := app.main:app


.PHONY: help
help:
	@echo "Makefile commands:"
	@echo "  make run-dev                   - Run the application in development mode"
	@echo "  make run                       - Run the application in production mode"
	@echo "  make test                      - Run the test suite"
	@echo "  make install-requirements-dev  - Install development dependencies (includes production dependencies)"
	@echo "  make install-requirements      - Install production dependencies"
	@echo "  make clean                     - Clean up logs and cache directories"
	@echo "  make help                      - Show this help message"


.PHONY: run-dev
run-dev:
	uvicorn $(APP_MODULE) \
		--host $(HOST) \
		--port $(PORT) \
		--reload 


.PHONY: run
run:
	uvicorn $(APP_MODULE) \
		--host $(HOST) \
		--port $(PORT)


# .PHONY: migration
# migration:
# 	docker compose exec api \
# 		alembic revision --autogenerate -m "$(m)"


# .PHONY: rollback
# rollback:
# 	docker compose exec api \
# 		alembic downgrade -1

.PHONY: test
test:
	pytest \
		--verbose \
		--cov=app \
		--cov-fail-under=70 \
		--cov-report=term-missing


.PHONY: lint
lint:
	ruff check .


.PHONY: install-requirements-dev
install-requirements-dev: install-requirements
	pip install -r requirements-dev.txt


.PHONY: install-requirements
install-requirements:
	pip install --upgrade pip
	pip install -r requirements.txt


.PHONY: clean
clean:
	@echo "Cleaning up directories..."
	find . -type d -name 'logs' -exec rm -r {} +
	find . -type d -name '.mypy_cache' -exec rm -r {} +
	find . -type d -name '__pycache__' -exec rm -r {} +
	find . -type d -name '.pytest_cache' -exec rm -r {} +
	@echo "Cleaning up files..."
	find . -type f -name '.coverage' -exec rm {} +
	find . -type f -name '*.py[co]' -delete
	find ./integration-tests -type f -name '*.xml' -exec rm {} +
	find ./tests -type f -name '*.xml' -exec rm {} +