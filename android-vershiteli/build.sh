#!/usr/bin/env bash
# Сборка APK без Gradle/Android Studio.
# Нужно (Ubuntu): apt-get install aapt apksigner dalvik-exchange android-sdk-platform-23 zipalign openjdk-17-jdk
set -euo pipefail
cd "$(dirname "$0")"
SDK=/usr/lib/android-sdk/platforms/android-23/android.jar
OUT=build; rm -rf $OUT; mkdir -p $OUT/classes $OUT/gen
KS=keystore/vershiteli.jks
[ -f $KS ] || { mkdir -p keystore; keytool -genkeypair -keystore $KS -alias vershiteli -keyalg RSA -keysize 2048 \
  -validity 10000 -storepass vershiteli -keypass vershiteli -dname "CN=Vershiteli Istorii"; }
aapt package -f -m -J $OUT/gen -M app/AndroidManifest.xml -S app/res -I $SDK
javac --release 8 -nowarn -d $OUT/classes -classpath $SDK $(find app/src $OUT/gen -name '*.java') 2>&1 | grep -v 'bootstrap\|obsolete\|-Xlint' || true
dalvik-exchange --dex --output=$OUT/classes.dex $OUT/classes
aapt package -f -M app/AndroidManifest.xml -S app/res -A app/assets -I $SDK -F $OUT/unsigned.apk
(cd $OUT && aapt add unsigned.apk classes.dex >/dev/null)
zipalign -f 4 $OUT/unsigned.apk $OUT/aligned.apk
apksigner sign --ks $KS --ks-pass pass:vershiteli --key-pass pass:vershiteli --out VershiteliIstorii.apk $OUT/aligned.apk
apksigner verify --print-certs VershiteliIstorii.apk | head -2
ls -la VershiteliIstorii.apk
