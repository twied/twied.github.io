---
title: "Glossary for LLM dummies"
date: 2026-12-11 00:00:02
excerpt: >
  Model names like
  "TURBO-Fable-Cold-Fusion-Heretic-NEO-CODER-MAX-72B-Q4_K_M-GGUF" give you a
  brain aneurysm? Let's pick that apart.
tags:
  - ai
  - llm
  - local-ai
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

**Token**: [Shorthand](https://en.wikipedia.org/wiki/Shorthand) for computers.
Take a large body of text. Now replace each letter of the alphabet, every digit
and every punctuation mark and so on with a number, like 1 for A, 2 for B, 3
for C and so on. Then count number pairs (so-called
"[Bigrams](https://en.wikipedia.org/wiki/Bigram)") and make a tally mark for
each time you have seen a "1" followed by a "2"; a "2" followed by a "1"; a "1"
followed by a "3", and so on. The most common pair is the winner and is
assigned the next free number. Replace all occurrences of these number pairs
with the newly assigned number, count Bigrams again, and assign the next
number. When you stop, you will most likely have numbers that are "composed" of
numbers that themselves are already composites, and represent comparatively
long sequences of letters. Each of those numbers is a token, the base "unit of
meaning" for a LLM. A token can be a single letter, a fragment of a word, an
entire word, or occasionally even a combination of words, depending on how
frequent these letters and words were in the training data:

<table border="1">
<tr>
  <th>What you type</th>
  <td>How</td>
  <td>·do</td>
  <td>es</td>
  <td>·a</td>
  <td>·large</td>
  <td>·lan</td>
  <td>guage</td>
  <td>·model</td>
  <td>·work</td>
  <td>?</td>
  <td>↵</td>
</tr>
<tr>
  <th>What the LLM sees</th>
  <td>477</td>
  <td>1376</td>
  <td>712</td>
  <td>289</td>
  <td>7893</td>
  <td>3398</td>
  <td>89321</td>
  <td>8742</td>
  <td>8932</td>
  <td>63</td>
  <td>3</td>
</tr>
</table>

When using an LLM from an AI provider, your primary concern is usually
*money per token*, but when you run the AI yourself and the tokens cost you
nothing, the more interesting metric is *time per token* (or its inverse,
*tokens per second*), i.e. not "how expensive is this conversation" but "how
long do I have to wait for an answer".

**Weight** or **parameter**: Under the hood, an LLM is little more than a bunch
of [artificial neural
networks](https://en.wikipedia.org/wiki/Neural_network_(machine_learning)) in a
trenchcoat. Roughly speaking, each weight or parameter represents the coupling
strength between two artificial neurons. More weights = more brains. OpenAI's
original GPT-1 from 2018 had 117 million weights, modern (late 2026) "frontier
level" LLMs are believed to have weights in the range of hundreds of billions,
potentially even low trillions (the big providers don't tell, so that's
educated guessing). For comparison, the human brain has about 86 billion
neurons and in the ballpark of 100 trillion connections, but take that
comparison with a grain of salt, as a brain does work differently. To run the
LLM, these weights need to fit into RAM (or VRAM, if your graphics card has its
own). Not an issue when using an LLM from a big provider, but a major
bottleneck when running your own.

**Base model** and **Fine-Tuning**: The first step of model generation is
pre-training. The model is shown a ridiculously huge amount of text, a couple
of trillion tokens' worth, and for every position it has to predict the next
token. A score called "loss" measures how wrong it was, and the weights are
nudged a tiny bit in the direction that makes the loss smaller. Repeat, and the
model becomes eerily good at continuing text. Exactly *how* to nudge the
weights (gradient descent, backpropagation, if you want to look it up) is both
an art and a science. Since this is a computer science blog and not a math
blog, I won't (and can't) go into details. The important part: it takes a lot
of computing power, but it's automated, and the result is a *base model*. Ask
it "What's the capital of France?" and it will happily continue with five more
quiz questions, because that's what text containing such a question tends to
look like. To turn it into an assistant, it needs fine-tuning: training on
example conversations, and on human (and increasingly machine) feedback about
which answers are "good". This is also where behaviors like helpfulness, tone,
and refusals get baked in, i.e. which topics should be answered ["I'm sorry
Dave, I'm afraid I can't do that"](https://knowyourmeme.com/memes/hal-9000).

**Safetensors** and **GGUF**: The two most common file formats for storing LLM
model data. What's "safe" about "safetensors"? Early on, models were stored in
[Python's pickle format](https://docs.python.org/3/library/pickle.html). I'll
let the official documentation do the talking:

> Warning: The pickle module **is not secure**. Only unpickle data you trust.
>
> It is possible to construct malicious pickle data which will **execute
> arbitrary code during unpickling**. Never unpickle data that could have come
> from an untrusted source, or that could have been tampered with.

"Safetensors" in contrast is a small JSON header, followed by the raw data for
the weights, stored as plain floating-point numbers. Nothing in there can
execute. Models are typically published with 16 bits per weight (`FP16` or
`BF16`), which is already half of the 32 bits of the old days. GGUF is similar
in spirit, except that it also packs tokenizer data and other metadata into the
same single file, and that it allows for variable quantization, e.g. storing
weights with only 4 bit per value. That makes the model *a lot* smaller and
allows for running models with more weights in the same amount of RAM. Note
that there are "split models", where the filenames read
`modelname-00001-of-x.gguf` and `modelname-00002-of-x.gguf` and so on. You'll
need all files, and point your programs to the first one in the sequence. The
other parts will be chain-loaded automatically.

**Inference Engine**: The software that loads the model data, tokenizes the
input, runs the whole "predict the next token" business, and provides an API
to interact with the model. [llama.cpp](https://github.com/ggml-org/llama.cpp)
is the one we'll use in this series; others you will run into are vLLM, and
friendly wrappers such as Ollama or LM Studio (several of which are built on
top of llama.cpp in the first place).

**Backend**: Running the neural networks requires multiplying billions of
floating point numbers. Doing that on the CPU is rather slow, so this task is
usually outsourced to specialized hardware. For us mere mortals who do not own
gigantic data centers, "specialized hardware" means "graphics card". Every
graphics card vendor has their own special interface for working with the
hardware, their own *backend*, and the inference engine has to support quite a
few of them: CUDA for NVIDIA, ROCm for AMD, SYCL for Intel, Metal for Apple, to
name a few, and Vulkan as a vendor-agnostic option.

**Memory bandwidth**: The dirty little secret of text generation. To produce
*one* token, the hardware has to read (nearly) *all* weights of the model from
memory once. The multiplications themselves are fast in comparison, waiting for
the data to arrive is what takes time. A rule of thumb for a regular ("dense")
model:

```
tokens per second ≤ memory bandwidth / model size in memory
```
{: .no-header }

That's why quantization makes models not just smaller but also *faster*, and
why a graphics card with fast memory beats a CPU with slow memory, even if the
CPU's compute is perfectly adequate.

**Harness**: The Inference Engine provides an API for interaction with the
model, but you will typically want to use some client software on your computer
instead of speaking raw HTTP and JSON. Think Claude Code, Open WebUI, or your
favorite coding assistant. This is where things like "tool calls", "agentic
behavior", "MCP", or "RAG" happen, not in the inference engine.

**Context window**: All the tokens in the conversation so far, strung together
as one long list: system prompt, tool definitions, your messages, the model's
answers, and its reasoning. Each model has a maximum context window size, and
the amount of RAM in the system usually also puts an upper limit on the
context window size. Once the conversation no longer fits into the context
window, things have to be dropped or "forgotten". A good harness might task a
secondary model with summarizing the conversation so far and replace the
context window with the (hopefully shorter) summary; a more pragmatic approach
is to simply remove old messages.

**KV cache**: While the model chews through the context, it computes
intermediate results ("keys" and "values") for every token and every layer.
They don't change when new tokens are appended, so the engine keeps them around
instead of recomputing them for every new token. This is the KV cache, and it's
what actually eats the RAM when you configure a large context window. It also
means that sending the same conversation prefix again is cheap, because most of
it is already cached. In everyday life, you'll be forgiven for using "context
window" and "kv cache" synonymously.

**System Prompt**: Some text that is prepended to the user input, for example
"`Pretend to be Shakespeare. Write in iambic pentameter and use 'thy' and
'thou'`". All of it ends up in one long token stream together with the user's
input. Special marker tokens, defined by the model's **chat template**, and
training teach the model to treat the system prompt as more authoritative, but
nothing *enforces* it. If you're thinking "gee, that sounds like [in-band
signaling](https://en.wikipedia.org/wiki/In-band_signaling)", yes it is,
with the [expected implications for safety and
security](https://knowyourmeme.com/memes/ignore-all-previous-instructions).

**Tool calling model**: A model that has been trained to emit some text, e.g.
"`<toolcall>...</toolcall>`" (the exact format differs from model to model, and
yes, this too is in-band signalling, with all the fun safety concerns that that
entails) when it wants certain tools to be invoked. This depends on the model
producing valid XML, or JSON, or whatever data format is used for these tool
calls, to work properly. Smaller models struggle with this, *hard*, even before
you consider proper escaping of control characters. Common tools are:

- retrieving the current date and time;
- reading, writing and listing files;
- performing a web search, and so on.

It is the harness (and not the inference engine!) that executes the specified
tool or command, and appends the output (e.g. the current date and time, a file
or directory's content) to the conversation as a new message.

**Agentic model**: Simply means that after a tool call, the models gets another
turn, as if it had played a Skip Card in Uno. The harness calls the model again
to produce the next output or actions, based on the result of the tool call.
This allows the model to "react", for example make a tool call to edit some
source code file, run tests, and based on the test results make further
modifications or declare job complete. To avoid a model to go on forever,
harnesses usually implement an upper limit of how many tool calls a model can
make in a row.

**MCP** or [**Model Context
Protocol**](https://en.wikipedia.org/wiki/Model_Context_Protocol) is an open
standard for how a harness discovers and talks to external tool servers, so
that tools become interchangeable and independent of model and harness.

**RAG** or [**Retrieval-augmented
generation**](https://en.wikipedia.org/wiki/Retrieval-augmented_generation):
Give the harness access to your data, find the pieces that are relevant to the
question (usually via a search over [embeddings]({% post_url
2026-12-11-llm-nutshell %}#translating-tokens-to-static-embeddings)), and paste
them into the prompt, and you can ask the model things like "from this heap of
unsorted PDFs, summarize my medical bills for 2025". Modern harnesses often do
the retrieval step as a tool call, which blurs the line between RAG and tool
calling.

**Reasoning** / **Reasoning model**: A "reasoning model" is one that has been
trained to first write out a "scratch area", marked with special text such as
"`<think>`" and "`</think>`" (again, the exact markers depend on the model),
and only then the actual answer that is presented to the user. The harness (or
the server) simply hides, or at least separates, the thinking part. It serves
as a place for the model to generate additional context before committing to an
answer, for example through tool calls. Thinking improves answers, but you pay
for it in tokens, i.e. in waiting time.

# Fantastic Models and Where to Find Them

The biggest collection of models is stored on [Hugging
Face](https://huggingface.co/). It's the "GitHub of LLMs". Downloading a model
is trivial, *finding* a model though is more like walking into a bazaar where
every stall sells kind of the same product under a different name, half the
signs are in a language you don't speak, and all the merchants are yelling at
the top of their lungs. Let's see if we can't make sense of a model name like
`TURBO-Fable-Cold-Fusion-Heretic-NEO-CODER-MAX-72B-Q4_K_M-GGUF`:

**Marketing noise**: `TURBO`, `Cold-Fusion`, `NEO` and `MAX` mean precisely
nothing. People or teams who fine-tune models towards specific purposes love
to stick their names and adjectives on the models as a kind of "branding".

**Model family and version** (Llama 3.3, Qwen 3.8, Gemma 4, gpt-oss, etc.): The
base architecture. Higher version *should* mean "better", but doesn't always.
Different families have different strengths, different versions fare better in
different categories of measurement. Perception is subjective, buyer beware.

**Parameter count** (7B, 27B, 70B): Billions of learned weights. More
parameters generally means more capability, bigger file size, more RAM, and
slower inference.

**Instruct / Chat / `it`**: Fine-tuned to follow instructions. *You want this!*
Without this tag, the model is a "base" model that just predicts the next
token; it will ramble instead of answering. Some families abbreviate it to
`it` ("instruction-tuned"), e.g. `gemma-4-31B-it`.

**Abliterated / Uncensored / Heretic**: Community-modified to remove refusal
behavior. The model will comply with requests the original would refuse.
"Abliterated" specifically refers to a technique that identifies the "refusal
direction" in the model's internal activations and then modifies the weights so
that the model can no longer express it. "Heretic" is the name of a tool that
automates this. Quality varies by who did it, and the digital brain surgery can
leave the model a bit dumber.

**Vision / VL**: Can process images in addition to text. For llama.cpp, this
requires a separate mmproj (multimodal projector) file next to the main model
file, which contains the vision encoder and bridges it to the language model.

**MoE (Mixture of Experts)**: Only a fraction of parameters activate per token.
A "321B MoE" with 18B active parameters generates tokens at roughly the speed
of an 18B model (remember: memory bandwidth), but is smarter than an 18B model
(typically somewhere between 18B and 321B). It does have a hunger for memory
like the 321B model though, because all the experts have to be loaded. Sounds
great on paper; I found it lacking when trying.

**Coder / Code**: Fine-tuned for programming. Better at code, sometimes worse
at conversation.

There are more fine-tuning tags, specializing the model for different use
cases: `chat`, `reasoning`, `math`, `translation`, `creative writing` to name
just a few. And yes, there's also fine-tunings for *that*.

**Quantization**: You want GGUF models for llama.cpp. Safetensors is the format
for PyTorch-based tooling (and where Stable Diffusion started), and llama.cpp
cannot load it. Converting is possible, but somebody has almost certainly done
it for you already. The **quantization suffix** for GGUF models, e.g. "Q4_K_M",
"Q5_K_S", or "IQ2_XXS" tell you how aggressively the model weights have been
compressed:

| Name    | Bits / Weight | Comment                                         |
|---------|---------------|-------------------------------------------------|
| Q2_K    | ~ 2.6 - 3     | Very lossy. Noticeably dumber.                  |
| Q3_K_M  | ~ 3.9         | Poor quality, only for huge models.             |
| Q4_K_M  | ~ 4.8         | The community default. Best quality-per-GB.     |
| Q5_K_M  | ~ 5.7         | A bit better than Q4, if you can afford it.     |
| Q6_K    | ~ 6.6         | Near-lossless. Diminishing returns vs Q5.       |
| Q8_0    | ~ 8.5         | Effectively lossless. Almost 2x the size of Q4. |

The exact numbers vary from model to model. The "K" means "K-quant", a
block-wise compression scheme. The suffix (S/M/L) selects how many tensors get
a few more bits than the base level, since some parts of the network are more
sensitive to compression than others; "S" is smaller and lossier, "L" is bigger
and better. Then there are IQ quants, a different family of schemes that
squeeze more quality out of very low bit rates (mostly relevant below Q4), and
"importance matrices" (imatrix), a calibration technique that decides which
weights are the important ones, and that can be applied on top. Finally,
Unsloth Dynamic (UD) quants use measured layer sensitivity to distribute bits.
*TL/DR*: For everyday use, use `Q4_K_M` or `Q5_K_M` if it fits. If you need
more room, `Q4_K_S`.

# How much model can I fit in my RAM

The GGUF file size on Hugging Face is roughly the model weight size in RAM.
Then add KV cache (context windows) and program overhead:

```
Total RAM ≈ GGUF file size + KV cache + program overhead
```
{: .no-header }

If you use a vision model, add the size of the mmproj file; if you use a draft
model (more on that in the next post), add that one too, including its own KV
cache.

The program overhead is the amount of RAM that the inference engine needs for
itself to run. KV cache depends on the context size you configure (`-c` flag)
and the model class. The exact formula for the size of the KV cache is `2 *
num_layers * num_kv_heads * head_dim * context_size * bytes_per_element`, where
`num_layers` is the number of transformer layers in the model, `num_kv_heads`
is the number of Key-Value heads, `head_dim` is the dimensionality of a single
head (usually `total_hidden_size / total_heads`), `context_size` the maximum
number of tokens in your context window, and `bytes_per_element` depends on the
data type used for storage, e.g. 2 bytes for `FP16` / `BF16`, 1 byte for
`Q8_0`, ~0.5 bytes for `Q4_0`. You either calculate, or you approximate:

| Model class | KV cache per 1K context tokens  | Program overhead  |
|-------------|---------------------------------|-------------------|
| 7B to 8B    | ~ 0.1 GB                        | 300 MB            |
| 27B to 32B  | ~ 0.3 GB                        | 500 MB            |
| 70B         | ~ 0.3 GB                        | 1 GB - 2 GB       |

These are ballpark figures for typical models at `FP16`. Newer architectures
can be much leaner (e.g. models that only look at a sliding window in most of
their layers), so treat the table as an upper bound, and check your model's
`README`.

Example: A 70B model at Q4_K_M is about 40 GB on disk. With `-c 8192` (8K
tokens of context), and using the default data type of `FP16`, that is roughly
40 + (8 * 0.3) + 2 = 45 GB. With `-c 32768` (32K), it is about 52 GB.

By default, the inference engine serves one conversation at a time. If you
happen to press "enter" on your prompt at just the right (or rather: wrong)
time where the LLM is busy generating a response for a different conversation,
you will just see a spinner, blinking cursor, or whatever else your system uses
to indicate "go grab a coffee, this will take a while". To avoid that, you can
create a second (or third or more) "slot" by giving the argument `--parallel
N`. This allows the server to work on `N` conversations at the same time. Each
slot requires its own, separate context window, so (depending on the version
and settings) the context window for each slot is only `1/N` of the total
context window size specified with `-c`. The slots take turns in a shared
batch, so the total throughput goes up, but each individual conversation gets a
bit slower.

# Summary

Go out and talk like a tech-bro now! You have a high level understanding of the
vocabulary around LLMs, and I have armed you with enough catchwords and slogans
to pitch a "multi-billion-dollar idea" to some investor (and share profits with
me). Or, if that's not quite your cup of tea, read up on how I set up local AI
on an AMD Strix Halo machine in the next blog entry of this series.

---

This is a part of a larger series of blog entries on the topic:

- [How LLMs work in a nutshell]({% post_url 2026-12-11-llm-nutshell %})
- [Glossary for LLM dummies]({% post_url 2026-12-11-llm-glossary %})
- [Local AI on AMD Strix Halo]({% post_url 2026-12-11-llm-strix-halo %})
- [My little Harness]({% post_url 2026-12-19-llm-my-little-harness %})
