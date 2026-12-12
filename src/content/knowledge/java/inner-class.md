---
title: 内部类
summary: '定义在另一个类内部的类分为三种：Inner Class 依附外部实例，可访问外部类的 private 成员；匿名类在实例化的同时定义实现；Static Nested Class 独立存在，不依附外部实例。业务代码中使用较少，但阅读框架源码时需要理解。'
category: java
node: java-oop-inner-class
order: 20
level: 进阶
tags: [内部类, 匿名类, 静态内部类]
updated: 2026-11-18
mindmap: java-oop-inner-class.mindmap.json
terms: []
sources:
  - title: 廖雪峰 Java 教程 · 内部类
    url: https://liaoxuefeng.com/books/java/oop/basic/inner-class/index.html
    note: Inner Class、Anonymous Class、Static Nested Class 三类的讲解参照。
---

类通常定义在包中，彼此平级。Java 允许将类定义在另一个类内部，统称为内部类（Nested Class）。业务代码中使用频率不高，但框架源码中较为常见，不理解会影响源码阅读。内部类分为三种，下面分别说明。

## 内部类（Inner Class）：依附外部实例

```mermaid
flowchart TD
  A["内部类"] --> B["Inner Class<br/>依附外部实例,可访问 private 成员"]
  A --> C["匿名类<br/>new 时定义实现,一次性"]
  A --> D["Static Nested Class<br/>不依附外部实例"]
  B --> E["Outer.this 指向外部实例"]
  C --> F["编译生成 Outer$1 之类"]
```

```java
class Outer {
    private String name;

    Outer(String name) {
        this.name = name;
    }

    class Inner {
        void hello() {
            System.out.println("你好, " + Outer.this.name);
        }
    }
}
```

Inner 定义在 Outer 内部。与普通类的主要区别在于：**Inner 实例不能独立存在，必须依附一个 Outer 实例**：

```java
Outer outer = new Outer("流光");
Outer.Inner inner = outer.new Inner();   // 注意写法:outer.new
inner.hello();   // 你好, 流光
```

`outer.new Inner()` 的语法反映了这种依附关系：先有 outer，才能创建 inner。Inner 实例内部隐式持有外部实例的引用，可通过 `Outer.this` 访问。

Inner 的另一个特性是能访问 Outer 的 private 字段和方法：它的作用域位于 Outer 内部，因此可以访问外部类的私有成员。上文 `hello()` 中直接读取 name 亦可，显式写出 `Outer.this.name` 更清晰。

编译后，Outer 生成 Outer.class，Inner 生成 Outer$Inner.class。`$` 是内部类在类文件名中的标记，并非乱码。

## 匿名类（Anonymous Class）：在实例化处定义实现

如果只需要临时实现一个接口且仅使用一次，单独定义具名类会引入不必要的样板代码。匿名类允许在 `new` 的同时给出实现：

```java
Runnable r = new Runnable() {
    @Override
    public void run() {
        System.out.println("跑起来");
    }
};
new Thread(r).start();
```

Runnable 是接口，不能直接实例化。这段代码实际定义了一个实现 Runnable 的匿名类并立即实例化。该类没有名字，编译后按出现顺序命名为 Outer$1.class、Outer$2.class。

匿名类也可以继承普通类：

```java
HashMap<String, String> map = new HashMap<>() {
    {
        put("A", "1");
        put("B", "2");
    }
};
```

这是继承 HashMap 的匿名类，内层花括号是实例初始化块。这种双花括号写法看似简洁，但会创建一个多余的匿名子类，序列化与 equals 行为都可能出现问题，不推荐在生产代码中使用。

匿名类与 Inner Class 本质相同：依附外部实例，并可访问外部类的 private 成员。JDK 8 之后，单方法接口的匿名类基本由 Lambda 表达式取代：

```java
Runnable r = () -> System.out.println("跑起来");
```

代码量显著减少，具体机制在第 7 章讨论。新代码中，函数式接口应优先使用 Lambda；匿名类适用于需要实现多个方法或继承类的场景。

## 静态嵌套类（Static Nested Class）

用 static 修饰的内部类性质不同：

```java
class Outer {
    private static String NAME = "OUTER";
    private String name;

    static class StaticNested {
        void hello() {
            System.out.println("你好, " + Outer.NAME);   // 只能访问静态成员
        }
    }
}

Outer.StaticNested sn = new Outer.StaticNested();   // 不需要 Outer 实例
sn.hello();
```

它不依附任何 Outer 实例，也没有 Outer.this，本质上是一个定义在 Outer 内部的独立类。它可以访问 Outer 的 private **静态**成员；实例字段无法访问，因为不存在可依附的外部实例。

将其移到 Outer 外部后会失去访问 private 成员的权限，这是嵌套定义的主要收益。Map.Entry 是典型的静态内部类：Entry 表示「键值对」，逻辑上属于 Map，但不需要依附某个 Map 实例。

## 三种形式的选型

| 种类 | 依附外部实例 | 访问外部 private | 典型场景 |
|---|---|---|---|
| Inner Class | 是 | 实例 + 静态 | 迭代器(依附集合实例) |
| Anonymous Class | 是 | 实例 + 静态 | 临时实现接口 / 继承类 |
| Static Nested Class | 否 | 仅静态 | 逻辑上归属外部类的独立类型 |

此外还有定义在方法内的局部类（Local Class），使用极少，规则与匿名类类似。

实践建议：能用顶层类解决时不要使用内部类；需要逻辑归属并访问 private 成员时，优先使用静态内部类；只有在确实需要依附外部实例状态时，才使用 Inner Class。

## 小结

- Inner Class 依附外部实例，通过 `outer.new Inner()` 创建，用 `Outer.this` 访问外部实例，可访问 private 成员；
- 匿名类在 `new` 处定义并实例化，编译为 Outer$1.class；单方法接口优先使用 Lambda；
- Static Nested Class 独立存在，只能访问外部静态成员，是最常用的内部类形式；
- 内部类的编译产物包含 $ 符号；业务代码中使用较少，但阅读框架源码需要理解。
