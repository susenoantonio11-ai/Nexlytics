# NLP Domain - Nexlytics

Text analytics modules untuk sentiment analysis, topic modeling, keyword extraction, classification, dan NER. Bilingual support (English + Indonesian).

## Komponen

### Backend Python (`ml_engine/domains/nlp/`)

| Module | Fungsi |
|--------|--------|
| `TextPreprocessor` | Lowercase, tokenize, stopword removal (EN+ID) |
| `SentimentAnalyzer` | Lexicon + negation + intensifier scoring |
| `TopicModeler` | LDA / NMF topic discovery |
| `KeywordExtractor` | TF-IDF + word frequency |
| `TextClassifier` | TF-IDF + LogisticRegression / SVM / NaiveBayes |
| `NamedEntityExtractor` | Regex + dictionary NER (MONEY, DATE, EMAIL, LOCATION, PERSON, URL) |
| `AspectSentimentAnalyzer` | Windowed ABSA (price, quality, delivery, service, design, performance) |

### Frontend Visualisasi (`src/visualizations/nlp/`)

| Component | Output |
|-----------|--------|
| `SentimentDashboard` | Donut + breakdown bars |
| `WordCloudChart` | Spiral-layout word cloud dengan brand palette |
| `TopicModelChart` | Per-topic card dengan top words + weight bars |
| `TextClassificationReport` | KPI cards (Acc/Prec/Rec/F1) + per-class table |
| `NLPConfusionMatrix` | Heatmap confusion matrix dengan diagonal highlight |
| `AspectSentimentPanel` | Per-aspect stacked sentiment distribution |

## Sample Data

`sample_data/nlp/product_reviews.csv` - 1000 product reviews dengan label sentiment, rating, kategori produk. Mix: 60% positive, 25% negative, 15% neutral.

## CRISP-DM Mapping

- **Data Understanding**: text statistics (n_tokens, vocabulary), language detection
- **Data Preparation**: cleaning, tokenization, stopword removal, lemmatization stub
- **Modeling**: TF-IDF + classifier (Logistic/SVM/NaiveBayes), LDA/NMF for topics
- **Evaluation**: confusion matrix, F1-macro, accuracy, classification report per kelas
- **Deployment**: realtime sentiment monitoring via WebSocket

## Method Monitor

Untuk setiap analisis:
- Sentiment: lexicon vs VADER vs BERT trade-off
- Classifier: TF-IDF vs deep learning rationale
- Topics: LDA vs NMF vs BERTopic comparison
- NER: rule-based vs spaCy vs transformer trade-offs

## Cara Pakai

```python
import pandas as pd
from ml_engine.domains.nlp import (
    SentimentAnalyzer, KeywordExtractor, TopicModeler,
    TextClassifier, AspectSentimentAnalyzer, NamedEntityExtractor,
)

df = pd.read_csv("sample_data/nlp/product_reviews.csv")
texts = df["review_text"].tolist()
labels = df["sentiment"].tolist()

# Batch sentiment
sentiment = SentimentAnalyzer().analyze_batch(texts)

# Topic modeling
topics = TopicModeler(method="lda").fit(texts, n_topics=5)

# Classifier
clf = TextClassifier(algorithm="logistic_regression").fit_evaluate(texts, labels)
print(clf["metrics"])  # {accuracy, precision, recall, f1, f1_macro}

# Aspect-based
aspects = AspectSentimentAnalyzer().analyze_batch(texts)
```

## Trade-off Decision Matrix

| Use Case | Recommended | Why |
|----------|-------------|-----|
| Quick MVP sentiment | Lexicon | Fast, no training |
| Domain-specific sentiment | Lexicon + custom dict | Easy to extend |
| Production sentiment | BERT (future) | Best accuracy |
| Topic discovery (short docs) | NMF | More coherent |
| Topic discovery (long docs) | LDA | Standard probabilistic |
| Classification baseline | LogReg + TF-IDF | Interpretable |
| Multi-class classifier | LinearSVM | Faster on text |
| NER with limited types | Rule-based | Sufficient |
| NER with rich entities | spaCy/BERT | More types covered |

## Referensi Akademik

- Salton & Buckley (1988) - Term-weighting approaches in automatic text retrieval
- Blei, Ng & Jordan (2003) - Latent Dirichlet Allocation
- Lee & Seung (1999) - Algorithms for non-negative matrix factorization
- Pontiki et al. (2014) - SemEval-2014 Aspect-Based Sentiment Analysis
- Hutto & Gilbert (2014) - VADER: A Parsimonious Rule-based Model for Sentiment Analysis
