import random
import string
from collections import Counter

import nltk
from nltk.corpus import stopwords

nltk.download("punkt", quiet=True)
nltk.download("stopwords", quiet=True)

_STOPWORDS = set(stopwords.words("english"))
_PUNCT = set(string.punctuation)


def rephrase(text: str) -> str:
    sentences = nltk.sent_tokenize(text)
    random.shuffle(sentences)
    return " ".join(sentences[: min(3, len(sentences))])


def summarize_text(
    text: str,
    *,
    min_words: int = 30,
    max_words: int = 50,
) -> str:
    """Generate a concise extractive summary using basic word-frequency scoring."""

    if not text:
        return ""

    sentences = [s.strip() for s in nltk.sent_tokenize(text) if s.strip()]
    if not sentences:
        return ""

    tokens = [
        token
        for token in nltk.word_tokenize(text.lower())
        if token not in _STOPWORDS and token not in _PUNCT
    ]
    if not tokens:
        tokens = [
            token
            for token in nltk.word_tokenize(text.lower())
            if token not in _PUNCT
        ]

    frequency = Counter(tokens)

    scored: list[tuple[float, int, str]] = []
    for index, sentence in enumerate(sentences):
        sentence_tokens = [
            token
            for token in nltk.word_tokenize(sentence.lower())
            if token not in _PUNCT
        ]
        if not sentence_tokens:
            continue
        score = sum(frequency.get(token, 0) for token in sentence_tokens)
        scored.append((score, index, sentence))

    if not scored:
        scored = [
            (len(sentence.split()), index, sentence)
            for index, sentence in enumerate(sentences)
        ]

    scored.sort(key=lambda item: item[0], reverse=True)

    selected: list[tuple[int, str]] = []
    word_total = 0
    for score, index, sentence in scored:
        selected.append((index, sentence))
        word_total += len(sentence.split())
        if word_total >= min_words:
            break

    if not selected:
        return ""

    selected.sort(key=lambda item: item[0])
    summary_words = " ".join(sentence for _, sentence in selected).split()

    if len(summary_words) > max_words:
        summary_words = summary_words[:max_words]

    return " ".join(summary_words).strip()
