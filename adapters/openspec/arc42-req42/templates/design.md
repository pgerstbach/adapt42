## 3. Context and Scope

<!-- Context and scope - as the name suggests - delimits your system (i.e. your scope) from all its communication partners (neighboring systems and users, i.e. the context of your system). -->

### 3.1 Business Context

<!-- Specification of **all** communication partners (users, IT-systems, ...) with explanations of domain specific inputs and outputs or interfaces. -->

**<Diagram or Table>**

**<optionally: Explanation of external domain interfaces>**

### 3.2 Technical Context

<!-- Technical interfaces (channels and transmission media) linking your system to its environment. -->

**<Diagram or Table>**

**<optionally: Explanation of technical interfaces>**

**<Mapping Input/Output to Channels>**

## 4. Solution Strategy

<!-- A short summary and explanation of the fundamental decisions and solution strategies, that shape system architecture. -->

## 5. Building Block View

<!-- The building block view shows the static decomposition of the system into building blocks (modules, components, subsystems, classes, interfaces, packages, libraries, frameworks, layers, partitions, tiers, functions, m... -->

### 5.1 Whitebox Overall System

<!-- Here you describe the decomposition of the overall system using the following white box template. -->

***<Overview Diagram>***

**Motivation**

*<text explanation>*

**Contained Building Blocks**
*<Description of contained building block (black boxes)>*

**Important Interfaces**
*<Description of important interfaces>*

#### 5.1.1 <Name black box 1>

<!-- Here you describe <black box 1> according the the following black box template: Purpose/Responsibility; Interface(s), when they are not extracted as separate paragraphs. This interfaces may include qualities and perfo... -->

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

<!-- Here you can specify the inner structure of (some) building blocks from level 1 as white boxes. -->

#### 5.2.1 White Box *<building block 1>*

<!-- ...describes the internal structure of *building block 1*. -->

*<white box template>*

#### 5.2.2 White Box *<building block 2>*

*<white box template>*

...

#### 5.2.3 White Box *<building block m>*

*<white box template>*

### 5.3 Level 3

<!-- Here you can specify the inner structure of (some) building blocks from level 2 as white boxes. -->

#### 5.3.1 White Box <*building block x.1*>

<!-- Specifies the internal structure of *building block x.1*. -->

*<white box template>*

#### 5.3.2 White Box <*building block x.2*>

*<white box template>*

#### 5.3.3 White Box <*building block y.1*>

*<white box template>*

## 6. Runtime View

<!-- The runtime view describes concrete behavior and interactions of the system’s building blocks in form of scenarios from the following areas: important use cases or features: how do building blocks execute them?; inter... -->

### 6.1 <Runtime Scenario 1>

- *<insert runtime diagram or textual description of the scenario>*
- _<insert description of the notable aspects of the interactions between the
building block instances depicted in this diagram.>_

### 6.2 <Runtime Scenario 2>

### 6.3 ...

### 6.4 <Runtime Scenario n>

## 7. Deployment View

<!-- The deployment view describes: technical infrastructure used to execute your system, with infrastructure elements like geographical locations, environments, computers, processors, channels and net topologies as well a... -->

### 7.1 Infrastructure Level 1

<!-- Describe (usually in a combination of diagrams, tables, and text): distribution of a system to multiple locations, environments, computers, processors, .., as well as physical connections between them; important justi... -->

***<Overview Diagram>***

**Motivation**

*<explanation in text form>*

**Quality and/or Performance Features**

*<explanation in text form>*

**Mapping of Building Blocks to Infrastructure**
*<description of the mapping>*

### 7.2 Infrastructure Level 2

<!-- Here you can include the internal structure of (some) infrastructure elements from level 1. -->

#### 7.2.1 *<Infrastructure Element 1>*

*<diagram + explanation>*

#### 7.2.2 *<Infrastructure Element 2>*

*<diagram + explanation>*

...

#### 7.2.3 *<Infrastructure Element n>*

*<diagram + explanation>*

## 8. Cross-cutting Concepts

<!-- This section describes crosscutting concepts (practices, patterns, regulations or solution ideas). -->

### 8.1 *<Concept 1>*

*<explanation>*

### 8.2 *<Concept 2>*

*<explanation>*

...

### 8.3 *<Concept n>*

*<explanation>*

## 9. Architecture Decisions

<!-- Important, expensive, large scale or risky architecture decisions including rationales. -->
