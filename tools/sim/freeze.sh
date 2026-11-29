#!/bin/bash
# gate-sim-2: freeze the live tree into a scratch copy.  freeze.sh NAME  -> /home/user/NAME
set -e
src=/home/user/foundress; dst=/home/user/$1
rm -rf "$dst"; mkdir -p "$dst/test-output"
cp -r $src/src $src/tools $dst/
cp $src/package.json $src/tsconfig.json $src/vitest.config.ts $src/vite.config.ts $dst/
ln -s $src/node_modules $dst/node_modules
ln -s $src/test-output/viab $dst/test-output/viab
echo "frozen $dst tree $(cd $dst && find src/sim src/worldgen src/core -type f -name '*.ts' | sort | xargs cat | md5sum | cut -c1-8)"
