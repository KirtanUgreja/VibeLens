# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 0.1.x   | ✅ Current         |

## Reporting a Vulnerability

If you discover a security vulnerability in VibeLens, please report it responsibly.

### How to Report

1. **Do NOT create a public GitHub issue** for security vulnerabilities.
2. Email us at: **security@vibelens.dev** (or create a private security advisory on GitHub)
3. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

### Response Timeline

- **Acknowledgment**: Within 48 hours
- **Assessment**: Within 7 days
- **Fix**: Within 30 days for critical issues

### Security Principles

VibeLens is designed with security in mind:

- **Local-first**: No user code ever leaves the machine without explicit consent
- **No telemetry**: Zero tracking or analytics by default
- **API keys in memory only**: BYOK API keys are never written to disk
- **No accounts required**: No personal data collected
