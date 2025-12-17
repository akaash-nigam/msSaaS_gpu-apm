# Hadoop & Spark: The Data Processing Framework Category

**Addendum to History of Cluster Management Software**

---

## The Question: Where Do Hadoop and Spark Fit?

This is a great question that highlights an important distinction in distributed systems. **Hadoop and Spark are NOT pure cluster managers** - they are **data processing frameworks** that happen to include resource management components.

Let's break this down clearly.

---

## Understanding the Categories

### Category 1: Pure Cluster Managers
**Purpose:** Manage resources and schedule jobs, but are agnostic to what those jobs do.

**Examples:** PBS, Slurm, Kubernetes, Mesos

**Characteristics:**
- Focus on resource allocation
- Schedule any type of workload
- Don't care about the application logic
- Provide general-purpose scheduling

### Category 2: Data Processing Frameworks (with Resource Management)
**Purpose:** Process data with a specific programming model, includes resource management to run that processing.

**Examples:** Hadoop MapReduce, Apache Spark

**Characteristics:**
- Focus on data processing paradigm
- Built-in resource management for their workloads
- Tightly coupled to their programming model
- Can run on top of pure cluster managers

### The Key Difference

```
Pure Cluster Manager:
    "Here are resources. Schedule anything."

Data Processing Framework:
    "Here's how to process data. We'll manage resources for that."
```

---

## Apache Hadoop: The Big Data Pioneer

### What is Hadoop? (2005-2006)

**Apache Hadoop**
- **Created:** 2005-2006
- **Developer:** Doug Cutting, Mike Cafarella (at Yahoo!)
- **Based on:** Google's MapReduce (2004) and GFS (2003) papers
- **Category:** **Data Processing Framework + Distributed Storage**

### Hadoop Ecosystem Components

Hadoop is actually **multiple things**:

```
Apache Hadoop Ecosystem
├── HDFS (Hadoop Distributed File System)
│   └── Distributed storage
├── MapReduce (v1)
│   └── Data processing framework
│   └── JobTracker/TaskTracker (resource management)
├── YARN (v2) - 2012
│   └── Resource manager (more general-purpose)
└── Hadoop Common
    └── Utilities and libraries
```

### Hadoop MapReduce v1 (2006-2012)

**What It Did:**
1. **Programming Model:** Map and Reduce paradigm for data processing
2. **Resource Management:** JobTracker scheduled tasks across nodes
3. **Data Storage:** HDFS stored data across cluster

**Architecture:**
```
┌─────────────────────────────────────┐
│         JobTracker (Master)         │
│    - Job scheduling                 │
│    - Task distribution              │
│    - Progress monitoring            │
└─────────────────────────────────────┘
                 ↓
┌──────────┐  ┌──────────┐  ┌──────────┐
│TaskTracker│ │TaskTracker│ │TaskTracker│
│  (Node)   │ │  (Node)   │ │  (Node)   │
│  ┌─────┐  │ │  ┌─────┐  │ │  ┌─────┐  │
│  │ Map │  │ │  │Map  │  │ │  │Map  │  │
│  │Reduce│ │ │  │Reduce│ │ │  │Reduce│ │
│  └─────┘  │ │  └─────┘  │ │  └─────┘  │
└──────────┘  └──────────┘  └──────────┘
                 ↓
┌─────────────────────────────────────┐
│         HDFS (Storage)              │
│    - Distributed data storage       │
└─────────────────────────────────────┘
```

**Example MapReduce Code:**
```java
// Map function
public class WordMapper extends Mapper<LongWritable, Text, Text, IntWritable> {
    public void map(LongWritable key, Text value, Context context) {
        String[] words = value.toString().split("\\s+");
        for (String word : words) {
            context.write(new Text(word), new IntWritable(1));
        }
    }
}

// Reduce function
public class WordReducer extends Reducer<Text, IntWritable, Text, IntWritable> {
    public void reduce(Text key, Iterable<IntWritable> values, Context context) {
        int sum = 0;
        for (IntWritable val : values) {
            sum += val.get();
        }
        context.write(key, new IntWritable(sum));
    }
}
```

**The Problem with Hadoop v1:**
- JobTracker was tightly coupled to MapReduce
- Couldn't run other workload types
- Single point of failure
- Limited scalability (4,000 nodes max)

### YARN: Making Hadoop More General (2012)

**YARN (Yet Another Resource Negotiator)**
- **Introduced:** 2012 with Hadoop 2.0
- **Purpose:** Separate resource management from data processing
- **Category:** **Cluster Manager** (more general-purpose)

**What Changed:**
```
Hadoop v1: MapReduce = (Data Processing + Resource Management)
                       All tightly coupled

Hadoop v2: MapReduce = Data Processing only
           YARN = Resource Management (separate)

This allowed other frameworks to use YARN!
```

**YARN Architecture:**
```
┌─────────────────────────────────────────┐
│       ResourceManager (Master)          │
│  ┌──────────────┐  ┌────────────────┐ │
│  │  Scheduler   │  │ApplicationManager│ │
│  └──────────────┘  └────────────────┘ │
└─────────────────────────────────────────┘
                 ↓
    ┌────────────────────────┐
    │ ApplicationMaster      │
    │ (per application)      │
    └────────────────────────┘
                 ↓
┌──────────┐  ┌──────────┐  ┌──────────┐
│NodeManager│ │NodeManager│ │NodeManager│
│  (Agent)  │ │  (Agent)  │ │  (Agent)  │
│ ┌────────┐│ │ ┌────────┐│ │ ┌────────┐│
│ │Container││ │ │Container││ │ │Container││
│ └────────┘│ │ └────────┘│ │ └────────┘│
└──────────┘  └──────────┘  └──────────┘
```

**YARN Can Run:**
1. **MapReduce** (original framework)
2. **Spark** (in-memory processing)
3. **Flink** (stream processing)
4. **Storm** (real-time processing)
5. **Tez** (directed acyclic graph processing)
6. **HBase** (NoSQL database)

**Verdict on YARN:**
✅ **YES, YARN is a Cluster Manager** - It's a general-purpose resource manager that can run multiple frameworks.

---

## Apache Spark: The In-Memory Revolution

### What is Spark? (2010/2014)

**Apache Spark**
- **Created:** 2010 (UC Berkeley AMPLab)
- **Open Sourced:** 2010
- **Apache Project:** 2014
- **Creator:** Matei Zaharia
- **Category:** **Data Processing Framework**

### Why Spark Was Created

**The Hadoop MapReduce Problem:**
- Writes intermediate results to disk
- Slow for iterative algorithms (ML, graph processing)
- Not good for interactive queries
- Verbose programming model

**Spark's Solution:**
- In-memory computation (100x faster)
- Unified programming model
- Rich APIs (Scala, Python, Java, R)
- Built for machine learning and streaming

### Spark Architecture

```
┌────────────────────────────────────────┐
│         Spark Application              │
│  ┌──────────────────────────────────┐ │
│  │      Driver Program              │ │
│  │  - SparkContext                  │ │
│  │  - DAG Scheduler                 │ │
│  │  - Task Scheduler                │ │
│  └──────────────────────────────────┘ │
└────────────────────────────────────────┘
                 ↓
    ┌────────────────────────┐
    │  Cluster Manager        │
    │  (YARN, Mesos, K8s, or  │
    │   Standalone)           │
    └────────────────────────┘
                 ↓
┌──────────┐  ┌──────────┐  ┌──────────┐
│ Executor │  │ Executor │  │ Executor │
│  Cache   │  │  Cache   │  │  Cache   │
│  Tasks   │  │  Tasks   │  │  Tasks   │
└──────────┘  └──────────┘  └──────────┘
```

**Key Point:** Spark itself does NOT manage cluster resources. It runs **ON TOP OF** cluster managers!

### Spark Can Run On:

1. **YARN** (most common in production)
   ```bash
   spark-submit --master yarn --deploy-mode cluster myapp.py
   ```

2. **Kubernetes**
   ```bash
   spark-submit --master k8s://https://k8s-api-server myapp.py
   ```

3. **Mesos**
   ```bash
   spark-submit --master mesos://mesos-master:5050 myapp.py
   ```

4. **Spark Standalone Mode** (built-in simple cluster manager)
   ```bash
   spark-submit --master spark://master:7077 myapp.py
   ```

### Spark Standalone Mode

Spark includes a **simple built-in cluster manager** for development and small deployments:

```
┌─────────────────────────────────────┐
│      Spark Master                   │
│  - Resource allocation              │
│  - Job scheduling                   │
└─────────────────────────────────────┘
                ↓
┌──────────┐  ┌──────────┐  ┌──────────┐
│Spark Worker│ │Spark Worker│ │Spark Worker│
└──────────┘  └──────────┘  └──────────┘
```

**But this is rarely used in production!** Most production deployments use YARN or Kubernetes.

### Spark Programming Model

**Example - Word Count:**
```python
from pyspark import SparkContext

sc = SparkContext("local", "WordCount")

# Read data
text = sc.textFile("hdfs://path/to/file.txt")

# Process (functional programming style)
counts = text.flatMap(lambda line: line.split(" ")) \
             .map(lambda word: (word, 1)) \
             .reduceByKey(lambda a, b: a + b)

# Save results
counts.saveAsTextFile("hdfs://path/to/output")
```

**Compare to MapReduce:** Much simpler! No separate Map and Reduce classes.

### Spark Ecosystem

```
Apache Spark Core (RDD API)
├── Spark SQL (DataFrames, structured data)
├── Spark Streaming (real-time processing)
├── MLlib (machine learning)
├── GraphX (graph processing)
└── SparkR (R language interface)
```

**Verdict on Spark:**
❌ **NO, Spark is NOT a Cluster Manager** - It's a data processing framework that runs on cluster managers.

---

## The Relationship: How They Work Together

### The Stack

```
┌─────────────────────────────────────────┐
│     Application / Workload              │
│  (Your actual data processing code)     │
└─────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│    Data Processing Framework            │
│  (Spark, Flink, MapReduce, etc.)        │
│  - Programming model                    │
│  - Data processing logic                │
└─────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│     Cluster Manager                     │
│  (YARN, Kubernetes, Mesos, Slurm)       │
│  - Resource allocation                  │
│  - Job scheduling                       │
│  - Node management                      │
└─────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│     Physical Infrastructure             │
│  (CPU, GPU, Memory, Storage, Network)   │
└─────────────────────────────────────────┘
```

### Example: Spark on YARN on Physical Cluster

```
Your Python Code (PySpark script)
         ↓
Spark Framework (processes data in-memory)
         ↓
YARN (manages cluster resources)
         ↓
Linux Nodes (physical servers with CPUs/GPUs)
         ↓
HDFS (distributed storage for data)
```

### The Layering Principle

Each layer abstracts the layer below:

1. **Physical Layer:** Actual hardware
2. **Cluster Manager:** Abstracts hardware into schedulable resources
3. **Framework:** Abstracts resource management into processing paradigms
4. **Application:** Your actual business logic

---

## Comparison Table: The Big Picture

### Classification of Major Systems

| System | Category | Manages Resources? | Processes Data? | Runs On Top Of? |
|--------|----------|-------------------|-----------------|-----------------|
| **PBS** | Cluster Manager | ✅ Yes | ❌ No | Hardware |
| **Slurm** | Cluster Manager | ✅ Yes | ❌ No | Hardware |
| **Kubernetes** | Cluster Manager | ✅ Yes | ❌ No | Hardware |
| **YARN** | Cluster Manager | ✅ Yes | ❌ No | Hardware |
| **Mesos** | Cluster Manager | ✅ Yes | ❌ No | Hardware |
| **Hadoop v1** | Hybrid | ✅ Yes | ✅ Yes | Hardware |
| **Spark** | Processing Framework | ❌ No* | ✅ Yes | YARN/K8s/Mesos |
| **Flink** | Processing Framework | ❌ No* | ✅ Yes | YARN/K8s/Mesos |
| **MapReduce** | Processing Framework | ❌ No** | ✅ Yes | YARN |
| **GPU Cluster Manager** | Cluster Manager | ✅ Yes | ❌ No | Hardware |

*Has basic standalone mode for dev/testing
**Originally yes in Hadoop v1, now runs on YARN

---

## Why This Distinction Matters

### 1. Deployment Architecture

**If you want to run Spark, you need:**
```
Spark (framework) + YARN/K8s (cluster manager) + Hardware
```

**Not just:**
```
Spark alone ❌
```

### 2. Scaling Considerations

**Cluster Manager Scaling:**
- Number of nodes in cluster
- Total CPU/GPU/memory available
- Network topology

**Framework Scaling:**
- Number of executors/workers
- Memory per executor
- Parallelism degree

### 3. Multi-Framework Environments

With YARN or Kubernetes, you can run multiple frameworks:

```
                YARN Cluster
                     ↓
    ┌────────────────┼────────────────┐
    ↓                ↓                ↓
  Spark          MapReduce         Flink
(in-memory)    (disk-based)    (streaming)
```

All sharing the same cluster resources!

### 4. Job Submission

**Submitting a Spark job:**
```bash
# Tell Spark which cluster manager to use
spark-submit \
  --master yarn \             # ← Cluster manager
  --deploy-mode cluster \
  --num-executors 10 \
  --executor-memory 4G \
  --executor-cores 4 \
  myapp.py                    # ← Your data processing code
```

**Submitting directly to cluster manager (Slurm):**
```bash
# Tell Slurm to run your program
sbatch \
  --nodes=10 \
  --gpus-per-node=4 \
  myjob.sh                    # ← Any program
```

---

## Historical Context: Why The Confusion?

### Hadoop's Dual Nature

**Hadoop v1 (2006-2012)** was confusing because it was **both**:
- A data processing framework (MapReduce)
- A cluster manager (JobTracker/TaskTracker)
- A storage system (HDFS)

All tightly coupled!

### The Great Separation (2012)

**Hadoop v2 with YARN** separated concerns:
```
Before YARN:
  Hadoop = Everything coupled together

After YARN:
  HDFS = Storage (can be used independently)
  MapReduce = Processing (runs on YARN)
  YARN = Resource Management (can run multiple frameworks)

  Spark = Processing (runs on YARN)
  Flink = Processing (runs on YARN)
  ...
```

This separation made everything clearer and more flexible.

---

## Where They Fit in Our History Document

### Updated Timeline with Hadoop/Spark

```
2000s: Grid Computing + Big Data Birth
├── Globus (2001)
├── TORQUE (2003)
├── Slurm (2003)
├── gLite (2004)
├── Hadoop v1 (2006) ←───── Hybrid (Framework + Manager)
└── Hadoop YARN (2012) ←─── Cluster Manager

2010s: Cloud Native + In-Memory Processing
├── Spark (2010) ←───────── Processing Framework
├── Mesos (2011)
├── YARN (2012)
├── Docker Swarm (2014)
└── Kubernetes (2014)
```

### Their Roles

**YARN's Role:**
- Evolved Hadoop into a general-purpose cluster manager
- Enabled the "data center OS" concept
- Bridged HPC and big data worlds
- Influenced modern container orchestration

**Spark's Role:**
- Revolutionized big data processing (speed)
- Made machine learning on big data practical
- Drove adoption of in-memory computing
- Showed value of unified APIs
- Created demand for better GPU support (MLlib)

---

## Modern Context: Spark + GPUs

### Spark 3.0+ with GPU Support

Recent Spark versions support GPUs:

```python
from pyspark.sql import SparkSession

spark = SparkSession.builder \
    .config("spark.executor.resource.gpu.amount", "1") \
    .config("spark.task.resource.gpu.amount", "0.5") \
    .getOrCreate()

# Now Spark can use GPUs for ML workloads!
```

**But who manages those GPUs?**
- **YARN** with GPU scheduling
- **Kubernetes** with NVIDIA device plugin
- **Slurm** with GPU gres

**Not Spark itself!** Spark requests GPUs from the cluster manager.

---

## Summary: The Clear Answer

### Hadoop

**Hadoop v1 (2006-2012):**
- **Category:** Hybrid (Framework + Manager)
- **Verdict:** Both data processing and resource management
- **Status:** Obsolete

**Hadoop YARN (2012-present):**
- **Category:** Cluster Manager
- **Verdict:** ✅ YES, it's a cluster manager
- **Usage:** Runs Spark, MapReduce, Flink, etc.

### Spark

**Apache Spark (2010-present):**
- **Category:** Data Processing Framework
- **Verdict:** ❌ NO, it's NOT a cluster manager
- **Usage:** Runs ON TOP of YARN, Kubernetes, or Mesos
- **Built-in Manager:** Has simple standalone mode, but not for production

### The Relationship

```
Spark needs YARN (or K8s, or Mesos)
YARN doesn't need Spark (can run many frameworks)

Therefore:
  YARN = Cluster Manager
  Spark = Framework (client of cluster manager)
```

---

## Implications for GPU Cluster Manager

### What We Can Learn

**From YARN:**
- Separation of concerns (resource management vs. workload)
- Pluggable scheduler architecture
- Container-based resource isolation
- Multi-framework support

**From Spark:**
- Importance of good APIs (Python, Scala, etc.)
- In-memory processing for iterative workloads
- ML/AI workload patterns
- User experience matters

**Our Approach:**
```
GPU Cluster Manager = Cluster Manager (like YARN)
    ↓
Can run: Spark jobs, PyTorch training, TensorFlow, etc.
Similar to: YARN, Kubernetes, Slurm
NOT like: Spark (which needs a cluster manager)
```

---

## Further Reading

### Hadoop
- Original Google MapReduce Paper (2004)
- "Hadoop: The Definitive Guide" - Tom White
- YARN Architecture Paper - Vavilapalli et al. (2013)

### Spark
- Spark RDD Paper - Zaharia et al. (2012)
- "Learning Spark" - O'Reilly (2020)
- Spark on Kubernetes Documentation

### The Big Picture
- "Designing Data-Intensive Applications" - Martin Kleppmann
- "Big Data: Principles and Best Practices" - Marz & Warren

---

**Document Version:** 1.0
**Last Updated:** October 16, 2025
**Part of:** History of Cluster Management Software

---

*"The best abstractions are those that you can understand at multiple levels of detail."*

*"Spark is to YARN what your application is to the operating system."*
