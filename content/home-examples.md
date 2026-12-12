## App | nour build

```nour
Executable app = {
	.root    = "src/main.c",
	.sources = { "src/*.c" },
	.cflags  = { "-O2", "-Wall" },
};

Project demo = {
	.version = "0.1.0",
	.targets = { &app },
};
```

```output
nour build  demo 0.1.0 · debug · 10 jobs

  ok        app              3 compiled, 0 reused, linked (0.1s)

Built in 260.4 ms (1 target, 3 compiled, 0 reused, 0 warnings)
```

## Library | nour build

```nour
Library mathlib = {
	.type            = STATIC,
	.sources         = { "math/*.c" },
	.public_includes = { "math" },
};

Executable app = {
	.root = "src/main.c",
	.deps = { &mathlib },
};

Project demo = {
	.version = "0.1.0",
	.targets = { &mathlib, &app },
};
```

```output
nour build  demo 0.1.0 · debug · 10 jobs

  ok        mathlib          1 compiled, 0 reused, archived (0.1s)
  ok        app              1 compiled, 0 reused, linked (0.0s)

Built in 522.4 ms (2 targets, 2 compiled, 0 reused, 0 warnings)
```

## Test | nour test

```nour
Test unit = {
	.sources = { "tests/test_*.c" },
	.deps    = { &mathlib },
};

Project demo = {
	.targets = { &mathlib, &app },
	.tests   = { &unit },
};
```

```output
Testing demo v0.1.0 [debug]
  ok        mathlib          1 compiled, 0 reused, archived (0.1s)
  ok        unit             2 compiled, 0 reused, 0/1 test links reused (0.0s)

  Running tests/test_calc.c
  ✓ calc.doubles                                0.00 ms

  ✓ 1 test: 1 passed, 0 failed, 0 skipped   918.2 ms
```

## Git dependency | nour build

```nour
Git cjson = github("DaveGamble/cJSON", "v1.7.18");

Library cjson_lib = {
	.from            = &cjson,
	.sources         = { "cJSON.c" },
	.public_includes = { "." },
};

Executable app = {
	.root = "src/main.c",
	.deps = { &cjson_lib },
};

Project demo = {
	.version = "0.1.0",
	.targets = { &cjson_lib, &app },
};
```

```output
nour build  demo 0.1.0 · debug · 10 jobs

  ✓ fetch cjson  v1.7.18                      401 KiB                 1.3s
  ok        cjson_lib        1 compiled, 0 reused, archived (0.1s)
  ok        app              1 compiled, 0 reused, linked (0.0s)

Built in 1.91 s (2 targets, 2 compiled, 0 reused, 0 warnings)
```

## Cross build | nour build --toolchain windows

```nour
Toolchain windows = {
	.cc     = "x86_64-w64-mingw32-gcc",
	.ar     = "x86_64-w64-mingw32-ar",
	.target = "x86_64-w64-mingw32",
};
```

```output
# no recorded output: needs the MinGW compiler
```

## Action | nour embed

```nour
/// Generate the embedded header
Action embed = script(
	needs: "include/app.h",
	makes: "src/app_header.h"
) {
	xxd -i include/app.h > src/app_header.h
};
```

```output
# prints nothing, and writes src/app_header.h:
unsigned char include_app_h[] = {
  0x23, 0x64, 0x65, 0x66, 0x69, 0x6e, 0x65, 0x20, 0x41, 0x50, 0x50, 0x20,
```
