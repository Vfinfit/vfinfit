allprojects {
    repositories {
        google()
        mavenCentral()
    }
}

val newBuildDir: Directory =
    rootProject.layout.buildDirectory
        .dir("../../build")
        .get()
rootProject.layout.buildDirectory.value(newBuildDir)

subprojects {
    val newSubprojectBuildDir: Directory = newBuildDir.dir(project.name)
    project.layout.buildDirectory.value(newSubprojectBuildDir)
}

// Force compileSdk 36 on every Android module (app + plugins) — some plugin
// transitive deps (flutter_plugin_android_lifecycle, via file_picker) require
// 36+ while this Flutter version's own default is 34, and plugin subprojects
// don't pick up the app module's or local.properties' override on their own.
// Registered before evaluationDependsOn below so afterEvaluate is hooked in
// prior to any project being forced to evaluate early.
subprojects {
    afterEvaluate {
        extensions.findByType(com.android.build.gradle.BaseExtension::class.java)?.let {
            it.compileSdkVersion(36)
        }
    }
}

subprojects {
    project.evaluationDependsOn(":app")
}

tasks.register<Delete>("clean") {
    delete(rootProject.layout.buildDirectory)
}
