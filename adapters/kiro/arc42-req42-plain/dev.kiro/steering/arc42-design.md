---
inclusion: fileMatch
fileMatchPattern: ".kiro/specs/**/design.md"
---

# design.md follows arc42

Keep what design.md is for — the technical architecture of this feature — but give it the arc42 structure below, keeping arc42's canonical section numbers so a reader recognises them. Use the sections this feature actually touches and leave the rest out rather than filling them with placeholder text.

## 3. Context and Scope

### 3.1 Business Context

**<Diagram or Table>**

**<optionally: Explanation of external domain interfaces>**

### 3.2 Technical Context

**<Diagram or Table>**

**<optionally: Explanation of technical interfaces>**

**<Mapping Input/Output to Channels>**

## 4. Solution Strategy

## 5. Building Block View

### 5.1 Whitebox Overall System

***<Overview Diagram>***

**Motivation**

*<text explanation>*

**Contained Building Blocks**
*<Description of contained building block (black boxes)>*

**Important Interfaces**
*<Description of important interfaces>*

#### 5.1.1 <Name black box 1>

*<Purpose/Responsibility>*

*<Interface(s)>*

*<(Optional) Quality/Performance Characteristics>*

*<(Optional) Directory/File Location>*

*<(Optional) Fulfilled Requirements>*

*<(optional) Open Issues/Problems/Risks>*

#### 5.1.2 <Name black box 2>

*<black box template>*

#### 5.1.3 <Name black box n>

*<black box template>*

#### 5.1.4 <Name interface 1>

...

#### 5.1.5 <Name interface m>

### 5.2 Level 2

#### 5.2.1 White Box *<building block 1>*

*<white box template>*

#### 5.2.2 White Box *<building block 2>*

*<white box template>*

...

#### 5.2.3 White Box *<building block m>*

*<white box template>*

### 5.3 Level 3

#### 5.3.1 White Box <*building block x.1*>

*<white box template>*

#### 5.3.2 White Box <*building block x.2*>

*<white box template>*

#### 5.3.3 White Box <*building block y.1*>

*<white box template>*

## 6. Runtime View

### 6.1 <Runtime Scenario 1>

- *<insert runtime diagram or textual description of the scenario>*
- _<insert description of the notable aspects of the interactions between the
building block instances depicted in this diagram.>_

### 6.2 <Runtime Scenario 2>

### 6.3 ...

### 6.4 <Runtime Scenario n>

## 7. Deployment View

### 7.1 Infrastructure Level 1

***<Overview Diagram>***

**Motivation**

*<explanation in text form>*

**Quality and/or Performance Features**

*<explanation in text form>*

**Mapping of Building Blocks to Infrastructure**
*<description of the mapping>*

### 7.2 Infrastructure Level 2

#### 7.2.1 *<Infrastructure Element 1>*

*<diagram + explanation>*

#### 7.2.2 *<Infrastructure Element 2>*

*<diagram + explanation>*

...

#### 7.2.3 *<Infrastructure Element n>*

*<diagram + explanation>*

## 8. Cross-cutting Concepts

### 8.1 *<Concept 1>*

*<explanation>*

### 8.2 *<Concept 2>*

*<explanation>*

...

### 8.3 *<Concept n>*

*<explanation>*

## 9. Architecture Decisions
