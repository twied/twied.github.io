---
title: "One layer further down"
layout: single
author_profile: true
sidebar:
  nav: "projects"
---

Hi, I'm Tim. I like finding out what happens one layer further down: how a VM
gets off the ground, how x86 encodes an instruction, and how LLMs "think".

I have written a [x86 real mode emulator](https://gitlab.com/twied/x86rme), a
[kvm based virtual machine manager that boots Linux and runs Docker containers
natively](https://gitlab.com/twied/kvmdemo), and I am working on a
[self-hosting compiler](https://gitlab.com/twied/exlutum).

Check out my [Wunderkammer]({{ '/wunderkammer/' | relative_url }}), my curio
cabinet of unfinished projects and ideas.

## Recent Blog Posts

{% assign recent = site.posts | where_exp: "p", "p.hidden != true" | slice: 0, 7 %}
<div class="entries-list">
  {% include documents-collection.html entries=recent type="list" %}
</div>

[All {{ site.posts | size }} posts &rarr;]({{ '/posts/' | relative_url }})
