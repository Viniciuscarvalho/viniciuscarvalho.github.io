---
layout: post
title: "System Design behind an app that organizes your apartment with AI"
date: 2026-12-14
categories:
  - architecture
  - ai
  - ios
  - android
  - system-design
tags:
  - system-design
  - architecture
  - ai
  - local-first
  - ios
  - android
  - llm
  - product-engineering
lang: en
alternate: /architecture/ai/ios/android/system-design/2026/12/14/system-design-behind-ape-em-dia.html
permalink: /en/architecture/ai/ios/android/system-design/2026/12/14/system-design-behind-ape-em-dia.html
---

This year I built [Apê em Dia](https://apeemdia.com.br): an app for people who are buying or renovating an apartment and need to keep contracts, bills, quotes and suppliers organized without getting lost in ten different WhatsApp threads.

I'm **not** going to show the "how" here (code, tools, numbers). I want to show the **"why"**: the System Design decisions that hold the app together. It's where I learned the most on this project, and the idea is that you can take these decisions to any product, not just this one.

## Starting with requirements, not technology

Before drawing a single box, I wrote down what the product **couldn't afford** to get wrong:

- Registering something takes a few taps, with no form-thinking.
- It works with bad signal. Anyone who has visited a construction site knows the 4G disappears right when you need that bill.
- AI is useful, but its cost has to be predictable.
- Personal data is treated with respect from day one.
- iOS and Android should feel like iOS and Android.

Every decision below comes from one of those lines.

## The big picture

```
 ┌────────────────────── Device ────────────────────────┐
 │   iOS app (native UI)      Android app (native UI)   │
 │            └──────── shared domain ───────────┘      │
 │                   local data first                   │
 └───────────────────────────┬──────────────────────────┘
                             │  signed identity
                    ┌────────▼────────┐
                    │  Edge backend   │   thin, stateless
                    └───┬──────────┬──┘
                        │          │
              ┌─────────▼───┐  ┌───▼──────────────┐
              │  AI service │  │ Identity and     │
              │  (gateway)  │  │ access rights    │
              └─────────────┘  └──────────────────┘
```

Simple on purpose. Let's go piece by piece.

## 1. Two native apps, one set of business rules

I wanted each platform's experience: the gestures, typography and navigation people already know. So the **UI is native** on both.

But duplicated business logic is a bug waiting to happen. That's why everything that doesn't depend on the screen lives in a **shared domain**, and each platform just "draws" on top of it.

The win isn't only less code. A rule change happens in one place and lands in both apps the same way. If you've ever fixed the same bug twice, in two different languages, you know.

## 2. Local-first: data is born on the device

Instead of "save to the cloud and download it back", the flow is the opposite: the record **is born on the device**, and the cloud only comes in for what really needs it.

That solves three things at once:

- **Speed:** the screen responds right away, no waiting on the network.
- **Reliability:** with no signal, the app is still useful.
- **Privacy and cost:** less data in transit and less data stored off the device.

The price is that the design has to be honest about what happens when two realities diverge. Worth it.

## 3. A thin backend, at the edge

The backend is **small and stateless**, and it runs close to the people using it. It doesn't keep sessions and it doesn't "remember" who called: the identity arrives signed in every request and is validated right there.

In practice that means:

- it scales without me thinking about servers;
- each call explains itself, which makes it easier to test and debug;
- the backend does **a few things well**, instead of becoming the place where everything ends up.

A rule that helped me: if a responsibility can live on the device, it lives on the device.

## 4. AI on a short leash

This is the part most people ask about. The person writes, speaks or sends a document, and the app organizes it. What changes everything is **the path the data takes**:

```
 input ──► try to solve without AI ──► solved? ──► review ──► save
                    │ no
                    ▼
             AI gateway ──► structured response ──► validation
                                                        │
                                       (invalid? falls back safely)
                                                        ▼
                                                 review ──► save
```

Three principles hold it together:

1. **AI is the last resort, not the first.** If a simple rule solves it, AI isn't even called. It's faster, cheaper and more predictable.
2. **AI never writes straight into the data.** The response has to come back in a structured format and pass validation. If it doesn't, the app treats it as a failure, not as truth.
3. **The person always confirms.** Between "the AI understood" and "saved" there's a review screen. Models get things wrong; the product can't depend on them being right every time.

## 5. Cost is an architecture requirement

In an AI product, cost isn't a financial detail you sort out later. **It's a requirement**, as important as latency.

So the AI service has its own protection layer: per-account and global budgets, input limits, retries that don't charge twice and, above all, **graceful degradation**. When AI isn't available for any reason, the person doesn't see a technical error: they just continue the manual way and nothing is lost.

The criterion I use: the app should never leave someone stranded because of a limit that is my problem, not theirs.

## 6. Paying and getting access don't happen at the same time

This was one of the nicest distributed-systems lessons applied to a small app.

The purchase happens in one place. The access right is checked in another. There's a gap between the two, and **the gap always exists**. It's eventual consistency in real life.

The design decision was to accept that instead of pretending it doesn't exist: the app knows how to wait, shows a clear state while it confirms, and retries politely. Someone who paid never ends up with an "and now what?" face.

## 7. Operating without fear

Good code you can't control in production is scary code. Two things help me sleep better:

- **Remote flags.** I can turn behavior on, off or tune it without shipping a new version, including as an emergency button.
- **Observability without personal data.** I need to know if the app broke, where people get stuck and how much AI costs. I don't need to know what's written in their contracts. Events are designed from the start to measure behavior, not content.

## What I take from this

- **Start from the requirements that can't fail.** Architecture is a consequence.
- **Clear boundaries beat shiny tools.** Anything external sits behind an interface, so I can swap a piece without rewriting the rest.
- **Simple first, AI later.** The best use of AI I made was knowing when not to call it.
- **Deciding what not to do** is half of design.

If you're building something similar, or just want to chat about architecture trade-offs in AI products, reach out. And if you want to see the result in your hands, the app is at [apeemdia.com.br](https://apeemdia.com.br).

See ya!
