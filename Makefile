.PHONY: install dev lint typecheck test test-coverage build quality contracts-check \
	repository-check graphify graphify-check \
	frontend-install frontend-dev frontend-lint frontend-typecheck \
	frontend-test frontend-test-coverage frontend-build frontend-quality \
	frontend-contracts-check

install: frontend-install

dev: frontend-dev

lint: frontend-lint

typecheck: frontend-typecheck

test: frontend-test

test-coverage: frontend-test-coverage

frontend-test-coverage:
	cd frontend && pnpm test:coverage

build: frontend-build

quality: frontend-quality

contracts-check: frontend-contracts-check

repository-check:
	cd frontend && pnpm quality:no-suppressions && pnpm agents:check && pnpm format:check

graphify:
	graphify update .

graphify-check:
	graphify check-update .

frontend-install:
	cd frontend && pnpm install --frozen-lockfile

frontend-dev:
	cd frontend && pnpm --filter @nexsignvault/web dev

frontend-lint:
	cd frontend && pnpm lint

frontend-typecheck:
	cd frontend && pnpm typecheck

frontend-test:
	cd frontend && pnpm test

frontend-build:
	cd frontend && pnpm build

frontend-quality:
	cd frontend && pnpm quality

frontend-contracts-check:
	cd frontend && pnpm --filter @nexsignvault/contracts generate:check
	cd frontend && pnpm --filter @nexsignvault/contracts build
	cd frontend && pnpm --filter @nexsignvault/contracts test
