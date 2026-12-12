# CLI sessions

Each section is `## command | alias | what it does | directory`, then a session recorded from a real
run of nour v0.1.0 on a Mac. Lines that start with `$ ` are typed; the rest is output. A line that
starts with `#` is a note, not output.

`$ command | label` starts a new step: the label names it in the terminal's timeline. A typed line
with no label belongs to the step before it, and `cd` moves the prompt. build.mjs turns these into
the terminal on the CLI page.

## new | n | Create a new project directory | ~/code
```session
$ nour new hello | Create a project
  Created hello
  Created hello/src
  Created hello/project.nour
  Created hello/src/main.c
  Created hello/.gitignore

  Project 'hello' created successfully!

  Next steps:
    cd hello
    nour run
$ cd hello | Build and run it
$ nour run

nour build  hello_project 0.1.0 · debug · 10 jobs

  ok        hello            1 compiled, 0 reused, linked (0.2s)

Built in 651.3 ms (1 target, 1 compiled, 0 reused, 0 warnings)
  build/debug/
  Running './build/debug/hello'
Hello, hello!
```

## init | i | Initialize the current directory as a project | ~/code/tool
```session
$ nour init | Set up this folder
  Created ./src
  Created ./project.nour
  Created ./src/main.c
  Created ./.gitignore

  Initialized Nour project in current directory.

  Next steps:
    nour run
$ ls | See what it made
project.nour  src
```

## build | b | Compile the project | ~/code/calc
```session
$ nour build | First build

nour build  demo 0.1.0 · debug · 10 jobs

  ok        mathlib          1 compiled, 0 reused, archived (0.2s)
  ok        app              1 compiled, 0 reused, linked (0.1s)

Built in 837.7 ms (2 targets, 2 compiled, 0 reused, 0 warnings)
  build/debug/
$ nour build | Nothing changed

nour build  demo 0.1.0 · debug · 10 jobs

  cached    mathlib          1 reused
  cached    app              1 reused

Built in 14.5 ms (2 targets, 0 compiled, 2 reused, 0 warnings)
  build/debug/
$ nour build -t mathlib | One target

nour build  demo 0.1.0 · debug · 10 jobs

  cached    mathlib          1 reused

Built in 12.5 ms (1 target, 0 compiled, 1 reused, 0 warnings)
  build/debug/
$ nour build -r | Release profile

nour build  demo 0.1.0 · release · 10 jobs

  ok        mathlib          1 compiled, 0 reused, archived (0.1s)
  ok        app              1 compiled, 0 reused, linked (0.0s)

Built in 167.8 ms (2 targets, 2 compiled, 0 reused, 0 warnings)
  build/release/
$ nour build -p release -j 2 | Named profile, 2 jobs

nour build  demo 0.1.0 · release · 2 jobs

  cached    mathlib          1 reused
  cached    app              1 reused

Built in 12.0 ms (2 targets, 0 compiled, 2 reused, 0 warnings)
  build/release/
$ cd .. | From another folder
$ nour build -C calc

nour build  demo 0.1.0 · debug · 10 jobs

  cached    mathlib          1 reused
  cached    app              1 reused

Built in 442.7 ms (2 targets, 0 compiled, 2 reused, 0 warnings)
  build/debug/
```

## run | r | Build and run the executable | ~/code/hello
```session
$ nour run | Build and run

nour build  hello_project 0.1.0 · debug · 10 jobs

  ok        hello            1 compiled, 0 reused, linked (0.2s)

Built in 651.3 ms (1 target, 1 compiled, 0 reused, 0 warnings)
  build/debug/
  Running './build/debug/hello'
Hello, hello!
$ nour run -r | Release profile

nour build  hello_project 0.1.0 · release · 10 jobs

  ok        hello            1 compiled, 0 reused, linked (0.2s)

Built in 198.9 ms (1 target, 1 compiled, 0 reused, 0 warnings)
  build/release/
  Running './build/release/hello'
Hello, hello!
$ cd ../calc | Pick the target
$ nour run -t app

nour build  demo 0.1.0 · debug · 10 jobs

  cached    mathlib          1 reused
  cached    app              1 reused

Built in 261.5 ms (2 targets, 0 compiled, 2 reused, 0 warnings)
  build/debug/
  Running './build/debug/app'
```

## test | t | Build and run the tests | ~/code/calc
```session
$ nour test | Every test

  Testing demo v0.1.0 [debug]
  ok        mathlib          1 compiled, 0 reused, archived (0.2s)
  ok        unit             2 compiled, 0 reused, 0/1 test links reused (0.1s)

  Running tests/test_calc.c
  ✓ calc.doubles                                0.00 ms

  ✓ 1 test: 1 passed, 0 failed, 0 skipped   1.10 s
$ nour test -f 'calc.*' | Only matching cases

  Testing demo v0.1.0 [debug]
  cached    mathlib          1 reused
  ok        unit             0 compiled, 2 reused, 1/1 test links reused (0.0s)

  Running tests/test_calc.c
  ✓ calc.doubles                                0.00 ms

  ✓ 1 test: 1 passed, 0 failed, 0 skipped   48.5 ms
$ nour test --list | List, run nothing

  Testing demo v0.1.0 [debug]
  cached    mathlib          1 reused
  ok        unit             0 compiled, 2 reused, 1/1 test links reused (0.0s)

  Running tests/test_calc.c
  calc.doubles
$ nour test --fail-fast | Stop at the first failure

  Testing demo v0.1.0 [debug]
  cached    mathlib          1 reused
  ok        unit             0 compiled, 2 reused, 1/1 test links reused (0.0s)

  Running tests/test_calc.c
  ✓ calc.doubles                                0.00 ms

  ✓ 1 test: 1 passed, 0 failed, 0 skipped   24.0 ms
$ nour test -r | Release profile

  Testing demo v0.1.0 [release]
  ok        mathlib          1 compiled, 0 reused, archived (0.1s)
  ok        unit             2 compiled, 0 reused, 0/1 test links reused (0.1s)

  Running tests/test_calc.c
  ✓ calc.doubles                                0.01 ms

  ✓ 1 test: 1 passed, 0 failed, 0 skipped   577.3 ms
```

## clean |  | Remove build artifacts and the build directory | ~/code/hello
```session
$ nour clean | This project
  ✓ build cache        111 KiB

  Cleaned 111 KiB
$ cd .. | Another project
$ nour clean -C calc
  ✓ build cache         86 KiB

  Cleaned 86 KiB
```

## gc |  | Remove unused build cache entries | ~/code/hello
```session
$ nour gc | After an edit
  Removed 3 unused cache entries
$ nour gc | Nothing left
  info: Nothing to remove
```

## actions |  | List the project's actions | ~/code/embed
```session
$ nour actions | List them
  embed   Generate the embedded header
```

## <action> |  | Run an action of the manifest | ~/code/embed
```session
$ nour embed | Run one
$ ls src | See what it made
app_header.h  main.c
```

## update |  | Move nour.lock to the newest commits | ~/code/json
```session
$ nour update | Every Git
  fetch cjson v1.7.18 ...
  ✓ fetch cjson  v1.7.18                      401 KiB                 1.4s
  info: nour.lock is up to date
$ nour update cjson | Just one
  fetch cjson v1.7.18 ...
  ✓ fetch cjson  v1.7.18                      401 KiB                 1.5s
  info: nour.lock is up to date
```

## add |  | Import a Library from a repository into dependency.nour | ~/code/hello
```session
$ nour add DaveGamble/cJSON | Newest version
  fetch cJSON v1.7.19 ...
  ✓ fetch cJSON  v1.7.19                      403 KiB                 2.8s

  error: DaveGamble/cJSON has no project.nour, so nothing was added. Describe its Library yourself:

Git cJSON = git("https://github.com/DaveGamble/cJSON.git", "v1.7.19");
Library cJSON_lib = { .from = &cJSON, .sources = { "src/*.c" }, .public_includes = { "include" } };
$ nour add DaveGamble/cJSON --rev v1.7.18 | A pinned version
  fetch cJSON v1.7.18 ...
  ✓ fetch cJSON  v1.7.18                      401 KiB                 1.3s

  error: DaveGamble/cJSON has no project.nour, so nothing was added. Describe its Library yourself:

Git cJSON = git("https://github.com/DaveGamble/cJSON.git", "v1.7.18");
Library cJSON_lib = { .from = &cJSON, .sources = { "src/*.c" }, .public_includes = { "include" } };
```

## lsp |  | Run the language server for manifests | ~/code/hello
```session
$ nour lsp | Start it
# Speaks the language server protocol on stdin and stdout.
# Your editor starts it; you do not run it by hand.
```
