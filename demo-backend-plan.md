# SentinelSMS - AI-Powered SMS Scam Detection

## Overview

SentinelSMS is an AI-powered mobile security application that analyzes SMS messages, identifies scam techniques, assigns a transparent risk score, and recommends an action to protect users from phishing and social engineering attacks.

Unlike traditional spam filters that simply label messages as spam or safe, SentinelSMS explains *why* a message is dangerous by identifying specific scam tactics such as impersonation, urgency manipulation, credential harvesting, and suspicious links.

The goal is to create a security-focused user experience that helps users understand and avoid increasingly sophisticated SMS scams.

---

## Problem Statement

Spam and scam SMS messages are becoming more convincing and difficult to identify. Attackers frequently impersonate trusted organizations, create urgency, and trick users into revealing sensitive information.

Users often lack visibility into why a message may be dangerous.

SentinelSMS addresses this by:
- Detecting scam techniques
- Providing explainable risk scoring
- Categorizing messages
- Recommending protective actions
- Demonstrating how decisions are made

---

# Key Features

### AI-Powered Threat Analysis
- Impersonation attempts
- Urgency language
- Credential harvesting
- Financial scams
- Suspicious links
- Social engineering tactics

### Explainable Risk Scoring
Example:
Risk Score: 91/100

Detected Signals:
- Bank Impersonation
- Urgency Language
- Credential Harvesting
- Suspicious Domain

### Action Recommendations

| Risk Score | Action |
|------------|---------|
| 0 - 25 | Safe |
| 26 - 50 | Flag |
| 51 - 75 | Delete |
| 76 - 100 | Quarantine |

---

# System Architecture

SwiftUI App -> FastAPI API -> AI Analysis (Gemini/OpenAI) -> Risk Engine -> JSON Response

---

# Tech Stack

## Mobile
- SwiftUI
- MVVM

## Backend
- FastAPI
- Python

## AI
- Gemini API or OpenAI API

---

# Team Responsibilities

## Developer 1 - Mobile
- SwiftUI Application
- Inbox Screen
- Analysis Screen
- Risk Visualization
- Action Recommendation UI

## Developer 2 - Backend
- FastAPI Service
- API Endpoints
- Request Validation
- Response Formatting

## Developer 3 - AI & Security
- Prompt Engineering
- Scam Detection Logic
- Risk Scoring Engine
- Edge Case Testing

---

# 6-Hour Timeline

Hour 1: Architecture, API contract, prompt design

Hour 2: SwiftUI screens, FastAPI skeleton, LLM testing

Hour 3: Threat analysis and scoring engine

Hour 4: App/backend integration

Hour 5: Explainability layer and threat breakdown UI

Hour 6: Testing, polish, demo preparation

---

# Future Enhancements

- Real SMS integration
- Threat intelligence feeds
- URL reputation checking
- Enterprise dashboard
- Multi-language support
