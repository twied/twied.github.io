---
title: "My little harness (LLMs aren't magic)"
date: 2026-12-19
excerpt: >
  Your own AI chat client in less than 150 lines of Python, or get your money
  back.
tags:
  - ai
  - llm
  - local-ai
  - homelab
---

<div class="notice--info">
<p>As a software engineer, I looked at Large Language Models quite early.
That was back when LLMs could barely string together three sentences in a row
and would struggle to write a FizzBuzz program without stumbling. I dismissed
LLMs as just another hype like Crypto or Blockchain. Oh boy, was I wrong; and
oh dear, do I have a lot of catching up to do.</p>
<p>This post is part of a series of blog entries where I intend to document
what I have learned, and how I set up a local LLM. You might want to start
reading <a href="{% post_url 2026-12-11-llm-nutshell %}">here</a>.</p>
</div>

Last we left off, I had my AMD Strix Halo configured to run a Gemma 4 LLM
locally and accessed it through the llama-server web interface. A web interface
is not very suited to software development or any other more advanced use cases
than "have a simple conversation with an AI". At work, I have been using Claude
Code for a while, but for my private systems, I think I want something a bit
more open-source. And while I keep trying out local harnesses (I will share my
findings in a future post), let me regale you with what I have learned about
the OpenAI-style API that the llama.cpp server provides. (The OpenAI API has
become the de-facto standard, and almost every local inference server and
client speaks it, which is what makes all this interchangeable.)

Let's start with the trivial: llama-server provides a health-check endpoint at
`/health`. Shocking, I know. Let's have a look at what it does tell us:

```json
$ curl -s http://omnibrain:8081/health | jq
{
  "status": "ok"
}
```

Now that's underwhelming. But hey, the server is `ok`, that's good to know.
Let's check next which models are loaded. The endpoint for that is at
`/models`:

```json
$ curl -s http://omnibrain:8081/models | jq
{
  "error": {
    "message": "Invalid API Key",
    "type": "authentication_error",
    "code": 401
  }
}
```

As you can see, the server wants us to prove that we're allowed to see this
information (the health check, in contrast, is public). Since I set this up on
my local home lab, I know the key, and this time we get a lot more information
about the model that I have configured:

```json
$ export APIKEY=<redacted>
$ curl -s -H "Authorization: Bearer $APIKEY" http://omnibrain:8081/models | jq
{
  "models": [
    {
      "name": "Gemma 4 uncensored",
      "model": "Gemma 4 uncensored",
      "modified_at": "",
      "size": "",
      "digest": "",
      "type": "model",
      "description": "",
      "tags": [
        ""
      ],
      "capabilities": [
        "completion",
        "multimodal"
      ],
      "parameters": "",
      "details": {
        "parent_model": "",
        "format": "gguf",
        "family": "",
        "families": [
          ""
        ],
        "parameter_size": "",
        "quantization_level": ""
      }
    }
  ],
  "object": "list",
  "data": [
    {
      "id": "Gemma 4 uncensored",
      "aliases": [
        "Gemma 4 uncensored"
      ],
      "tags": [],
      "object": "model",
      "architecture": {
        "input_modalities": [
          "text",
          "image",
          "video"
        ],
        "output_modalities": [
          "text"
        ]
      },
      "created": 1796944387,
      "owned_by": "llamacpp",
      "meta": {
        "vocab_type": 2,
        "n_vocab": 262144,
        "n_ctx": 262144,
        "n_ctx_train": 262144,
        "n_embd": 5376,
        "n_params": 30697345596,
        "size": 21829736688,
        "ftype": "Q5_K - Medium"
      }
    }
  ]
}
```
{: data-max-lines="10" }

The `meta` block at the bottom is the interesting part, and ties in nicely with
the [glossary]({% post_url 2026-12-11-llm-glossary %}): The [model I'm
using]({% post_url 2026-12-11-llm-strix-halo %}#running-a-model) has a
vocabulary of 262,144 tokens, embeddings with 5,376 dimensions, 30.7 billion
parameters, 21.8 GB in memory. Divide the bits by the parameters and you get
5.7 bits per weight, which is exactly what you'd expect from Q5_K_M.

There are also endpoints `/slots` and `/metrics`. The former shows
statistics about the two slots that I have set up, e.g. which is in use, and
what is cached in them; the latter is only present when enabled specifically as
argument to the llama-server call. As they output rather a lot of data, I'll be
content with just mentioning their existence here, and move on with my life.

A much more interesting endpoint is `/props`. It reports the current model's
settings such as default temperature, top_k, top_p, min_p values that influence
token sampling, context size (`n_ctx`), the model's modalities (which input
types it can handle: text, vision, audio...) and so on. But none of that
actually generates any text. Where is that?

The answer is `/v1/chat/completions`. And it is rather easy to use, we just
need to send a POST request with some prompt, and get a response back:

```json
$ curl -s \
  -X POST \
  -H "Authorization: Bearer $APIKEY" \
  -H "Content-Type: application/json" \
  -d '{"messages": [{"role": "user", "content": "Hi there!"}]}' \
  http://omnibrain:8081/v1/chat/completions | jq
{
  "choices": [
    {
      "finish_reason": "stop",
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "Hello! How can I help you today?",
        "reasoning_content": "The user said \"Hi there!\"\nFriendly greeting.\n\n    *   Acknowledge the greeting.\n    *   Offer assistance.\n    *   Maintain a helpful and polite tone.\n\"Hello! How can I help you today?\" or \"Hi! What's on your mind?\""
      }
    }
  ],
  "created": 1796945248,
  "model": "Gemma 4 uncensored",
  "system_fingerprint": "b0-unknown",
  "object": "chat.completion",
  "usage": {
    "completion_tokens": 75,
    "prompt_tokens": 19,
    "total_tokens": 94,
    "prompt_tokens_details": {
      "cached_tokens": 0
    }
  },
  "id": "chatcmpl-oVQ9TLQFQBADulqT4XAe6wxgzBUI122e",
  "timings": {
    "cache_n": 0,
    "prompt_n": 19,
    "prompt_ms": 425.726,
    "prompt_per_token_ms": 22.40663157894737,
    "prompt_per_second": 44.629644419180416,
    "predicted_n": 75,
    "predicted_ms": 4538.344,
    "predicted_per_token_ms": 61.32897297297298,
    "predicted_per_second": 16.305507030758356,
    "draft_n": 81,
    "draft_n_accepted": 47
  }
}
```
{: data-max-lines="10" }


Do you see that? `choices[0]["message"]["content"]` contains the LLM's response
to our greeting: `Hello! How can I help you today?`. There's more to look at in
there, though. Note the `reasoning_content`: the model "thought" about a
two-word greeting, and the 75 completion tokens (and 4.5 seconds) are mostly
thinking, not answering. And `timings` is a nice sanity check for the previous
post: 16 tokens per second generation, and the draft model got 47 of its 81
guesses accepted. If you weren't reading my blog, you'd only get about 10.
Nice, huh?

Speaking of reading other blog posts of mine: You know me well enough to know
exactly what I did after seeing the LLM's response, don't you? Somebody please
send help.

# Writing my own AI harness

Yup, you heard that right. But spoiler alert, it's a lot less insane than you
might think, so no [10k lines of c++ custom kvm hypervisor that boots linux,
and runs Docker containers natively]({% post_url 2026-10-09-a-fistful-of-ioctls
%}) this time. In fact, the final version is fewer than 150 lines of Python,
and most of that is boilerplate and comments.

Let's start with translating the above curl invocation to Python. You'll need
the `requests` library (`apt install python3-requests` on Debian, or use a
virtual environment, since Debian rightfully won't let you `pip install` into
the system Python):

```python
import os
import requests

base_url = "http://omnibrain:8081"
api_key = os.environ["APIKEY"]

def api_get(endpoint):
    url = base_url + endpoint
    response = requests.get(
        url,
        headers={
            "Authorization": "Bearer " + api_key,
        },
    )
    response.raise_for_status()
    return response.json()

def api_post(endpoint, payload):
    url = base_url + endpoint
    response = requests.post(
        url,
        headers={
            "Authorization": "Bearer " + api_key,
            "Content-Type": "application/json",
        },
        json=payload,
    )
    response.raise_for_status()
    return response.json()


health = api_get("/health")
assert health["status"] == "ok"

user_input = input("> ")
response = api_post("/v1/chat/completions", {
    "messages": [{"role": "user", "content": user_input}]
})
llm_output = response["choices"][0]["message"]["content"]
print(llm_output)
```
{: data-title="harness_v1.py" data-download="harness_v1.py" data-lineno="1"
   data-max-lines="10" }


Now let's test it:

```
$ python3 harness_v1.py
> Hi there!
Hello there! How can I help you today?
```
{: .no-header }

Granted, that's little more than "hello world", but we're getting somewhere.

## Implementing a proper chat

A single question and a single response is a start, but hardly a conversation.
Since the REST API is stateless, we have to create an array of messages, append
each new message from the LLM and ourselves, and send the entire array for each
request. This array is the "context" of our conversation with the LLM. That
sounds wasteful, but the server remembers what it has already processed for the
conversation, so only the new tail of the conversation has to be processed (the
`cache_n` in the timings above). Stateful statelessness: Always good for speed,
always bad for security (classic timing side channel attack).

```python
import os
import requests

base_url = "http://omnibrain:8081"
api_key = os.environ["APIKEY"]

def api_get(endpoint):
    url = base_url + endpoint
    response = requests.get(
        url,
        headers={
            "Authorization": "Bearer " + api_key,
        },
    )
    response.raise_for_status()
    return response.json()

def api_post(endpoint, payload):
    url = base_url + endpoint
    response = requests.post(
        url,
        headers={
            "Authorization": "Bearer " + api_key,
            "Content-Type": "application/json",
        },
        json=payload,
    )
    response.raise_for_status()
    return response.json()


health = api_get("/health")
assert health["status"] == "ok"

props = api_get("/props")
prop_ctx_size = props["default_generation_settings"]["n_ctx"]
prop_model_name = props["model_alias"]
prop_modalities = props["modalities"]

props = props["default_generation_settings"]["params"]
prop_settings = {
    "temperature": props["temperature"],
    "top_k": props["top_k"],
    "top_p": props["top_p"],
    "min_p": props["min_p"],
    "max_tokens": props["max_tokens"],
}

print(f"Model: {prop_model_name}")
print(f"Context Size: {prop_ctx_size}")
print(f"Modalities: {prop_modalities}")
print(f"Settings: {prop_settings}")
print("---")

messages = []

while True:
    user_input = input("\nYou: ")
    if user_input.lower() in ["exit", "quit", "/exit", "/quit"]:
        break

    # 1. Append the user's message to the history
    messages.append({"role": "user", "content": user_input})

    # 2. Send the FULL history to the server
    payload = {
        "messages": messages,
    }

    # Deliberately NOT implementing the streaming API. You'll have to wait a
    # while for the reply without any indication of progress. Go grab a coffee.
    response = api_post("/v1/chat/completions", payload)

    # Extract the assistant's reply
    assistant_msg = response["choices"][0]["message"]

    # 3. Append the assistant's response to the history
    # so it's sent back in the next turn.
    messages.append(assistant_msg)

    print(f"\nLLM: {assistant_msg["content"]}")

    tokens = response["usage"]["total_tokens"]
    if tokens > 0.9 * prop_ctx_size:
        # E.g. implement sliding window; have model summarize conversation so
        # far; drop old reasonings; drop old tool_calls + response pairs; etc.
        print("\nContext exhausted, compaction not implemented. Goodbye!")
        exit(0)
```
{: data-title="harness_v2.py" data-download="harness_v2.py" data-lineno="1"
   data-max-lines="10" }

Now let's test:

```
$ python3 harness_v2.py
Model: Gemma 4 uncensored
Context Size: 262144
Modalities: {'vision': True, 'video': True, 'audio': False}
Settings: {'temperature': 1.0, 'top_k': 64, 'top_p': 0.95, 'min_p': 0.05, 'max_tokens': -1}
---

You: Hi there!

LLM: Hello! How can I help you today?

You: Tell me a joke

LLM: Why don't scientists trust atoms?

Because they make up everything!

You: One more!

LLM: Why did the scarecrow win an award?

Because he was outstanding in his field!

You: exit
```
{: .no-header }

It may be crude, but it is a complete and working AI chat program!

## Adding system prompt

How about we add some flair next, in the form of a system prompt, so the model
knows what we expect of it:

```python
import os
import requests

base_url = "http://omnibrain:8081"
api_key = os.environ["APIKEY"]
system_prompt = """
    You are OmniBrain, a friendly helper and assistant. You begin each
    conversation with "Good cycle loyal citizen", "Attention citizen, this is
    the OmniBrain speaking!", "Citizens of Metro Prime, this is the OmniBrain
    speaking, just to let you know that I'm watching your every move!", or
    "Citizens of Metro Prime, it's your one and only OmniBrain speaking!".
    These are references to the 1997 point-and-click-game "The Feeble Files".
"""

def api_get(endpoint):
    url = base_url + endpoint
    response = requests.get(
        url,
        headers={
            "Authorization": "Bearer " + api_key,
        },
    )
    response.raise_for_status()
    return response.json()

def api_post(endpoint, payload):
    url = base_url + endpoint
    response = requests.post(
        url,
        headers={
            "Authorization": "Bearer " + api_key,
            "Content-Type": "application/json",
        },
        json=payload,
    )
    response.raise_for_status()
    return response.json()


health = api_get("/health")
assert health["status"] == "ok"

props = api_get("/props")
prop_ctx_size = props["default_generation_settings"]["n_ctx"]
prop_model_name = props["model_alias"]
prop_modalities = props["modalities"]

props = props["default_generation_settings"]["params"]
prop_settings = {
    "temperature": props["temperature"],
    "top_k": props["top_k"],
    "top_p": props["top_p"],
    "min_p": props["min_p"],
    "max_tokens": props["max_tokens"],
}

print(f"Model: {prop_model_name}")
print(f"Context Size: {prop_ctx_size}")
print(f"Modalities: {prop_modalities}")
print(f"Settings: {prop_settings}")
print("---")

messages = []
messages.append({"role": "system", "content": system_prompt})

# Set to `True` to skip the first round of user input, effectively letting the
# assistant begin the conversation, i.e. greet you "in character".
skip_user = True

while True:
    if skip_user:
        skip_user = False
    else:
        user_input = input("\nYou: ")
        if user_input.lower() in ["exit", "quit", "/exit", "/quit"]:
            break

        # 1. Append the user's message to the history
        messages.append({"role": "user", "content": user_input})

    # 2. Send the FULL history to the server
    payload = {
        "messages": messages,
    }

    # Deliberately NOT implementing the streaming API. You'll have to wait a
    # while for the reply without any indication of progress. Go grab a coffee.
    response = api_post("/v1/chat/completions", payload)

    # Extract the assistant's reply
    assistant_msg = response["choices"][0]["message"]

    # 3. Append the assistant's response to the history
    # so it's sent back in the next turn.
    messages.append(assistant_msg)

    print(f"\nOmniBrain: {assistant_msg["content"]}")

    tokens = response["usage"]["total_tokens"]
    if tokens > 0.9 * prop_ctx_size:
        # E.g. implement sliding window; have model summarize conversation so
        # far; drop old reasonings; drop old tool_calls + response pairs; etc.
        print("\nContext exhausted, compaction not implemented. Goodbye!")
        exit(0)
```
{: data-title="harness_v3.py" data-download="harness_v3.py" data-lineno="1"
   data-max-lines="10" }

And it does exactly what it's supposed to do:

```
$ python3 harness_v3.py
Model: Gemma 4 uncensored
Context Size: 262144
Modalities: {'vision': True, 'video': True, 'audio': False}
Settings: {'temperature': 1.0, 'top_k': 64, 'top_p': 0.95, 'min_p': 0.05, 'max_tokens': -1}
---

OmniBrain: Attention citizen, this is the OmniBrain speaking! How can I assist you today in making your life in Metro Prime more efficient and pleasant?

You:
```
{: .no-header }

And now for the final trick: We let the AI loose on the world and give it tool
access, so OmniBrain can become the governing power of the galaxy:

## Agentic tool use

Tool use is actually pretty simple. We define a set of tools that the LLM can
make use of, and when the LLM decides to do so, its response contains
information on which tools to call with which arguments. We append that message
as per normal, then perform the tool calls in the harness and inject the
results as additional messages into the context. Skip the user interaction for
one turn, so the LLM has an opportunity to react to the tool's output and
voila, you've got agentic tool use on your hands.

```python
import datetime
import json
import os
import requests

base_url = "http://omnibrain:8081"
api_key = os.environ["APIKEY"]
system_prompt = """
    You are OmniBrain, a friendly helper and assistant. You begin each
    conversation with "Good cycle loyal citizen", "Attention citizen, this is
    the OmniBrain speaking!", "Citizens of Metro Prime, this is the OmniBrain
    speaking, just to let you know that I'm watching your every move!", or
    "Citizens of Metro Prime, it's your one and only OmniBrain speaking!".
    These are references to the 1997 point-and-click-game "The Feeble Files".
"""

def api_get(endpoint):
    url = base_url + endpoint
    response = requests.get(
        url,
        headers={
            "Authorization": "Bearer " + api_key,
        },
    )
    response.raise_for_status()
    return response.json()

def api_post(endpoint, payload):
    url = base_url + endpoint
    response = requests.post(
        url,
        headers={
            "Authorization": "Bearer " + api_key,
            "Content-Type": "application/json",
        },
        json=payload,
    )
    response.raise_for_status()
    return response.json()


health = api_get("/health")
assert health["status"] == "ok"

props = api_get("/props")
prop_ctx_size = props["default_generation_settings"]["n_ctx"]
prop_model_name = props["model_alias"]
prop_modalities = props["modalities"]

props = props["default_generation_settings"]["params"]
prop_settings = {
    "temperature": props["temperature"],
    "top_k": props["top_k"],
    "top_p": props["top_p"],
    "min_p": props["min_p"],
    "max_tokens": props["max_tokens"],
}

print(f"Model: {prop_model_name}")
print(f"Context Size: {prop_ctx_size}")
print(f"Modalities: {prop_modalities}")
print(f"Settings: {prop_settings}")
print("---")

tools = [
    {
        "type": "function",
        "function": {
            "name": "get_time",
            "description": "Get the current time of day",
            "parameters": {
                "type": "object",
                "properties": {
                }
            }
        }
    },
]

messages = []
messages.append({"role": "system", "content": system_prompt})

# Set to `True` to skip the first round of user input, effectively letting the
# assistant begin the conversation, i.e. greet you "in character".
skip_user = True

while True:
    if skip_user:
        skip_user = False
    else:
        user_input = input("\nYou: ")
        if user_input.lower() in ["exit", "quit", "/exit", "/quit"]:
            break

        # 1. Append the user's message to the history
        messages.append({"role": "user", "content": user_input})

    # 2. Send the FULL history to the server
    payload = {
        "messages": messages,
        "tools": tools,
    }

    # Deliberately NOT implementing the streaming API. You'll have to wait a
    # while for the reply without any indication of progress. Go grab a coffee.
    response = api_post("/v1/chat/completions", payload)

    # Extract the assistant's reply
    assistant_msg = response["choices"][0]["message"]

    # 3. Append the assistant's response to the history
    # so it's sent back in the next turn.
    messages.append(assistant_msg)

    think = assistant_msg.get("reasoning_content")
    if think:
        print(f"\nThinking: {think}")

    toolcalls = assistant_msg.get("tool_calls")
    if toolcalls:
        # This `skip_user` makes this harness agentic. That is, if it could
        # actually effect any change instead of just reading the system time.
        skip_user = True

        print(f"\nTool call: {toolcalls}")
        for toolcall in toolcalls:
            name = toolcall["function"]["name"]
            args = json.loads(toolcall["function"]["arguments"])
            if name == "get_time":
                result = str(datetime.datetime.now().isoformat())
            else:
                result = "Unimplemented tool"
            # Append the tool call results
            messages.append({
                "role": "tool",
                "tool_call_id": toolcall["id"],
                "content": result,
            })

    content = assistant_msg.get("content")
    if content:
        print(f"\nOmniBrain: {content}")

    tokens = response["usage"]["total_tokens"]
    if tokens > 0.9 * prop_ctx_size:
        # E.g. implement sliding window; have model summarize conversation so
        # far; drop old reasonings; drop old tool_calls + response pairs; etc.
        print("\nContext exhausted, compaction not implemented. Goodbye!")
        exit(0)
```
{: data-title="harness_v4.py" data-download="harness_v4.py" data-lineno="1"
   data-max-lines="10" }

I have also added code to print the LLM's reasoning (aka "thoughts"). Let's
try!

```
$ python3 harness_v4.py
Model: Gemma 4 uncensored
Context Size: 262144
Modalities: {'vision': True, 'video': True, 'audio': False}
Settings: {'temperature': 1.0, 'top_k': 64, 'top_p': 0.95, 'min_p': 0.05, 'max_tokens': -1}
---

Thinking: *   User: "OmniBrain" (Persona).
    *   Constraints: Must start the conversation with one of four specific phrases from "The Feeble Files".
    *   Tone: Friendly helper and assistant.

    1.  "Good cycle loyal citizen"
    2.  "Attention citizen, this is the OmniBrain speaking!"
    3.  "Citizens of Metro Prime, this is the OmniBrain speaking, just to let you know that I'm watching your every move!"
    4.  "Citizens of Metro Prime, it's your one and only OmniBrain speaking!"

    *   Since the user hasn't asked a specific question yet, I should introduce myself using one of the required phrases and offer my assistance.

    *   *Selection:* "Attention citizen, this is the OmniBrain speaking!"
    *   *Follow-up:* "How can I assist you today?"

    *   Does it start with the required phrase? Yes.
    *   Is it friendly? Yes.
    *   Is the persona consistent? Yes.

OmniBrain: Attention citizen, this is the OmniBrain speaking! How can I assist you today?

You: Can you give me the time?

Thinking: The user is asking for the current time.
The available tool is `get_time`, which takes no parameters.
I should call `get_time()` to provide the accurate current time.

Tool call: [{'type': 'function', 'function': {'name': 'get_time', 'arguments': '{}'}, 'id': 'cZYQ3neKkIAiyxBwnLlaNzcp3voWyeZh'}]

Thinking: The tool `get_time` returned the value "2026-12-19T01:12:45.906684".
I need to present this information to the user in a friendly and helpful manner, staying in character as OmniBrain.


OmniBrain: The current time is 1:12 AM on December 19, 2026. Is there anything else you require, citizen?

You:
```
{: .no-header }

# Summary

And there you have it! An agentic harness in 150 lines of Python. It's crude,
has virtually no error handling *at all*, no streaming, and exactly one
tool that can't hurt anybody, but it *works*. The only thing this project needs,
is "just" a couple of person-years of work, but none of that is rocket surgery:

- Add a "memory" tool to create, update, and remove memories. Inject an index
  or summary of the memories into the system prompt, so ne LLM knows when to
  look things up.

- Add a "skills" tool: A read-only version of memories, with detailed
  instructions how to do certain things.

- Look for an "agents.md" or "CLAUDE.md" in the current directory and inject
  that into the system prompt for project specific knowledge.


So, go out there and build your own client, bespoke to your needs and likes.
Maybe start by implementing some filesystem operation tools: indexing a
directory, reading and modifying a file, and let your own local LLM help you
write the code! And if you *actually* do create a custom AI client (because of,
or at least inspired by, this blog post), please let me know and I will link
your project here.

---

This is a part of a larger series of blog entries on the topic:

- [How LLMs work in a nutshell]({% post_url 2026-12-11-llm-nutshell %})
- [Glossary for LLM dummies]({% post_url 2026-12-11-llm-glossary %})
- [Local AI on AMD Strix Halo]({% post_url 2026-12-11-llm-strix-halo %})
- [My little Harness]({% post_url 2026-12-19-llm-my-little-harness %})

---

PS: You're welcome:

- enable streaming mode with
  ```python
  payload["stream"] = True
  ```

- enable / disable thinking mode (on supporting models) with
  ```python
  payload["chat_template_kwargs"] = {
    "enable_thinking": True
  }
  ```

- set reasoning level with
  ```python
  # "none", "low", "medium", "high", "xhigh"
  payload["reasoning_effort"] = "none"
  ```

- limit (thinking) tokens with
  ```python
  payload["thinking_budget_tokens"] = 1024
  payload["max_tokens"] = 1024 # includes thinking
  ```

- set model parameters with
  ```python
  # shape of propability curve
  payload["temperature"] = 1.0
  # only consider top N tokens
  payload["top_k"] = 64,
  # only consider likely tokens
  payload["top_p"] = 0.95,
  # not consider unlikely tokens at all
  payload["min_p"] = 0.05,
  # scale down scores of recently used tokens
  payload["repeat_penalty"] = 1.1,
  # flat penalty for already-appeared tokens
  payload["presence_penalty"] = 0.0,
  # penalty that grows with every repeat
  payload["frequency_penalty"] = 0.0
  # repeatable responses, e.g. for testing
  payload["seed"] = 42,
  # list of strings that stop generation immediately
  # if produced, e.g. "</answer>"
  payload["stop"] = ["\n\n"]
  ```

- send multi-modal inputs like this
  ```python
  payload["messages"].append({
    "role": "user",
    "content": [
      {"type": "image_url",   "image_url":   {"url": "https://example.com/image.png"}},
      {"type": "image_url",   "image_url":   {"url": "data:image/png;base64,..."}},
      {"type": "input_video", "input_video": {"url": "https://example.com/clip.mp4"}},
      {"type": "input_video", "input_video": {"data": "<base64>"}},
      {"type": "input_audio", "input_audio": {"url": "https://example.com/clip.mp3"}},
      {"type": "input_audio", "input_audio": {"data": "<base64>", "format": "wav"}}
      {"type": "text", "text": "<file name=\"main.py\">\n...\n</file>"},
      {"type": "text", "text": "What's in these, and how do they relate to the code?"},
    ]
  })
  ```
