# Contributing Guide

Thank you for your interest in contributing to the BTC Trading Bot project!

## Development Setup

1. Clone the repository
2. Install Docker Desktop (with WSL2 integration if on Windows)
3. Run `make setup` to initialize environment
4. Run `make up` to start all services

## Project Structure

```
btc-yield-bot/
├── services/           # Backend services
│   ├── api/           # FastAPI REST API
│   ├── data-worker/   # Data ingestion (Milestone 1)
│   └── strategy-engine/ # Trading strategies (Milestone 2)
├── dashboard/         # React frontend
├── infra/            # Infrastructure configs
│   └── timescaledb/  # Database schemas
└── docs/             # Documentation
```

## Development Workflow

### Making Changes

1. Create a feature branch: `git checkout -b feature/your-feature-name`
2. Make your changes
3. Test locally: `make up` and verify services work
4. Commit with clear messages
5. Push and create a pull request

### Code Style

**Python (FastAPI Services):**
- Follow PEP 8
- Use type hints
- Document functions with docstrings
- Format with black (will be added in pre-commit hooks)

**JavaScript/React:**
- Use ES6+ syntax
- Functional components with hooks
- PropTypes or TypeScript (to be added)
- Format with prettier (will be added in pre-commit hooks)

**SQL:**
- Use lowercase for keywords
- Descriptive table and column names
- Include comments for complex queries

### Testing

Tests will be added in Milestone 2+. Future requirements:
- Unit tests for strategy engine
- Integration tests for API endpoints
- E2E tests for critical user flows

### Commit Messages

Format: `<type>: <subject>`

Types:
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `style:` Code style changes (formatting, etc.)
- `refactor:` Code refactoring
- `test:` Adding or updating tests
- `chore:` Maintenance tasks

Example: `feat: add moving average crossover strategy`

## Roadmap and Milestones

See [ROADMAP.md](ROADMAP.md) for current milestone and upcoming work.

### Current Focus: Milestone 1 - Data & Storage

Priority areas:
- TimescaleDB schema design
- Yahoo Finance data ingestion
- Data retention policies

## Getting Help

- Check existing issues and documentation
- Open an issue for bugs or feature requests
- Tag issues appropriately (bug, enhancement, question)

## Code Review Process

1. All changes require review
2. CI must pass (when implemented)
3. Update documentation as needed
4. Ensure backwards compatibility

## Definition of Done

A task is complete when:
- [ ] Code is written and tested locally
- [ ] Documentation is updated
- [ ] Tests pass (when test suite exists)
- [ ] Code is reviewed
- [ ] `make up` successfully starts all services

## Future Enhancements (Post-MVP)

- Pre-commit hooks (black, pylint, prettier)
- CI/CD pipeline (GitHub Actions)
- Automated testing
- Code coverage reporting
- Performance benchmarks

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
