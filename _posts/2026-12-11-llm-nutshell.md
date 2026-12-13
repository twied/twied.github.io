---
title: "How LLMs work, in a nutshell"
date: 2026-12-11 00:00:01
excerpt: >
  AI appears to be magical and able to do anything. What is it really when we
  peek behind the curtain, and how does it work? An explanation in layman's
  terms.
tags:
  - ai
  - llm
---

<div class="notice--info">
<p>As a software engineer, I looked at Large Language Models quite early.
That was back when LLMs could barely string together three sentences in a row
and would struggle to write a FizzBuzz program without stumbling. I dismissed
LLMs as just another hype like Crypto or Blockchain. Oh boy, was I wrong; and
oh dear, do I have a lot of catching up to do.</p>
<p>This post is the beginning of a series of blog entries where I intend to
document what I have learned, and how I set up a local LLM.</p>
</div>

## The short answer

Just like your cellphone predicts (or *guesses*) what word you might mean when
you start typing, an LLM guesses what the most likely next word in a book,
letter, news article or poem could be, if it started with the text you gave it
as a "prompt".

Do that in a loop, always appending the next word, and eventually you will get
a complete response. No ghost in the machine, no god, no sentience, no
consciousness; just math and guesswork.

That is all that AI really is: "artificial" for certain, but certainly not
"intelligent", regardless of what some people want you to believe. What it
actually is, however, is *a very useful and powerful tool*. One that is worth
studying and understanding, so that it can be used effectively.

With that said, let's look at how an LLM *actually does* predict the next word:

## Translating words to tokens

First of all: LLMs don't actually predict *words*, but rather *tokens*. A
"token" can be a single letter, a fragment of a word, an entire word, or
sometimes even a combination of words. It's
[Shorthand](https://en.wikipedia.org/wiki/Shorthand) for computers. Each model
has a different dictionary of tokens, telling it that "token 477 means 'How'",
"token 7893 means 'large'", and so on. Early LLMs had ten thousands of entries
in that dictionary, modern models well into the hundred thousands. The first
entries of these dictionaries are typically individual letters or bytes, so
that any word, even unknown and nonsensical ones, can be encoded. Translating
the text into a series of tokens makes it more dense and compact, and might
look something like this:

<table border="1">
<tr>
  <th>Text</th>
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
  <th>Tokens</th>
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

Assuming ASCII encoding, the example text above is transformed from a 38-long
series of letters (represented by numbers between 0 and 127), to a 11-long
series of tokens (represented by numbers between 0 and whatever the size of the
dictionary is).

## Translating tokens to static embeddings

These tokens are then translated using the next dictionary, called the
Embedding Matrix. It maps from tokens to an embedding, a vector of
floating-point numbers. These vectors are rather large or "high dimensional",
and have hundreds if not thousands of entries or "dimensions", not only two or
three like the ones you know from your math classes in school. Each dimension
represents some kind of attribute, and might look like this:

| Token | Word  | Sweet | Round | Technology    |
|-------|-------|-------|-------|---------------|
| 452   | Apple | 0.9   | 0.8   | 0.7           |
| 812   | Pear  | 0.8   | 0.5   | 0.0           |
| 990   | Phone | 0.0   | 0.2   | 0.9           |


In a real LLM, we don't have column labels like "Sweet." The model discovers
its own dimensions during training, and they are rarely as tidy as "one column
per human concept". It's closer to the truth that *directions* in the vector
space carry meaning: some direction might loosely correspond to "verb-ness",
another to "related to liquids".

The fun part about these embeddings is, that you can think of them as points in
space, and then do geometry on them. Calculating the distance between two
embeddings gives you their relatedness. The embedding for "Apple" is quite
close to the embedding for "Pear", but very far from "Concrete". Additionally,
you can do embedding arithmetic! Here's a famous example: "A king, who is not a
man but instead a woman, that is a queen". Or expressed as mathematical
formula:

```
  embedding("King")
- embedding("Man")
+ embedding("Woman")
-----------------
≈ embedding("Queen")
```
{: .no-header }

(That example comes from the 2013 word2vec work on *static* word embeddings. It
works much less cleanly inside a modern LLM, but it conveys the idea, and was
simply too illustrative to omit.)

This is great for words with well defined and unique meaning, but how does an
LLM know when "Apple" refers to a fruit, and when to a piece of technology;
when a "ruler" exercises government, and when it measures distance; when a
"nail" goes on a finger tip and when it goes into the wall

## Transforming static embeddings into contextual embeddings

A series of "Transformer" layers (the "T" in "GPT") are next in line. Each
layer combines an "attention" step with a regular feed-forward artificial
neural network. The attention step is where the magic of context happens: for
each embedding, it modifies its values based on the other embeddings in the
input. (In the decoder-only models used for chatbots, an embedding can only
"look at" the ones that came *before* it, never at what comes later.) It
doesn't *replace* the embedding, it *adds* to it, therefore shifting the
meaning. Basically, if it sees the embedding for "Phone" near "Apple", the
vector for "Apple" is shifted towards the "Technology" area of the map. If it
sees "eating" or "Pear" near it, the vector for "Apple" is shifted towards the
"Fruit" area of the map. It most likely ends up pointing "somewhere in
between", and that "not exactly here or there" is how connotations are formed.

Not all of the layers (GPT-3 for example has 96 of them) do the same thing.
Research suggests that some handle basic grammar and syntax (who is the
subject, what is the verb), some more complex relationships (which pronoun
refers to which noun), some entirely abstract concepts, although nobody can
cleanly point at "layer 42 does irony". In any case, towards the top, the
layers accumulate the essence of the input in the last embedding in the list.
After all layers have done their thing, this embedding represents the model's
opinion on what the continuation, the next embedding that should follow the
original input, should be.

There's just one minor blemish, and I've hinted at it already: What if there's
no token where the continuation points to in the embedding space?

## Un-embedding into tokens

The model now passes this vector through a Linear Layer (often called the
"Language Model Head"). This is essentially the Embedding Matrix in reverse: It
compares that high-dimensional vector with every entry in the vocabulary and
produces one score (called "logit") for each token. The higher the score, the
better the token fits.

One *could* always pick the highest-scoring token. That is a legitimate
strategy (called "greedy decoding"), but it leads to deterministic and rather
boring output: the same prompt gives the same answer, *forever and always*.
Instead, a function called "softmax" translates the scores into probabilities,
and the next token is *drawn* from that distribution:

| Token           | Probability   |
|-----------------|---------------|
| The             | 0.02%         |
| Apple           | 10%           |
| Paris           | 0.0001%       |
| London          | 0.001%        |
| **Banana**      | **85%**       |
| (100,000+ more) | ...           |

How the draw happens is controlled by a handful of "sampling parameters" that
you'll see again later in this series: *temperature* (flatten or sharpen the
distribution; low is conservative, high is creative and occasionally
unhinged), *top-k* (only consider the k most probable tokens), *top-p* (only
consider the smallest set of tokens whose probabilities add up to p), and
*min-p* (drop tokens that are much less likely than the best one). Model
authors usually publish recommended values.

## De-tokenization and looping

Once a token is chosen (e.g. "Banana"), the token ID is converted back into
human-readable text, and printed on your screen:

```
Banana
```
{: .no-header }

A single word (or fragment of a word) is generated per turn. To get the next
word of the response, the model starts the entire process over from the
beginning. It takes your original prompt *plus* the word it just generated,
feeds them both back into the start, and predicts the next word that comes
after "Banana". This goes on, until a special "done" token is generated, akin
to "over" when radioing, and the response is complete.

# Where do the numbers come from?

All those dictionaries and layers contain billions of numbers, the "weights".
They are not written by hand. In a first phase, "pre-training", the model is
shown an enormous amount of text, and for each position it has to predict the
next token. Whenever it is wrong, its weights are nudged a tiny bit so that it
would have been less wrong. This is the part that's so expensive, because you
have to repeat this a few trillion times, requiring entire data centers of
processor powers if you don't want to wait a century or two. But then, the
model becomes eerily good at continuing text.

# Summary

In short, for the impatient:

1. Input "`How does a large language model work?`"
2. Tokenizer: → `["How", "·do", "es", "·a", "·large", "·lan", "guage", "·model", "·work", "?", "↵"]` (IDs)
3. Embedding: → `[Vector1, Vector2, Vector3, ...]` (Static)
4. Transformer layers: → `[Vector1, Vector2, Vector3, ...]` (Contextual)
5. Output Head: → Probability map of all tokens
6. Sampling: → Pick a token
7. Loop: Append token to input and repeat.

That's it. If you want more than just this superficial understanding of the
subject, go watch [3 Blue 1 Brown's video series on neural
networks](https://www.youtube.com/playlist?list=PLZHQObOWTQDNU6R1_67000Dx_ZCJB-3pi)
or read the original "[Attention is all you
need](https://arxiv.org/abs/1706.03762)" paper.

---

This is a part of a larger series of blog entries on the topic:

- [How LLMs work in a nutshell]({% post_url 2026-12-11-llm-nutshell %})
- [Glossary for LLM dummies]({% post_url 2026-12-11-llm-glossary %})
- [Local AI on AMD Strix Halo]({% post_url 2026-12-11-llm-strix-halo %})
- [My little Harness]({% post_url 2026-12-19-llm-my-little-harness %})
