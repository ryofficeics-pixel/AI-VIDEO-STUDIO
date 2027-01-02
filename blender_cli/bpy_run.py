"""Run a bpy script with Blender's own Python: blender -b --python bpy_run.py -- <script.py> <args...>"""
import os, runpy, sys
sys.dont_write_bytecode = True
args = sys.argv[sys.argv.index("--") + 1:]
sys.argv = args
sys.path.insert(0, os.path.dirname(os.path.abspath(args[0])))
runpy.run_path(args[0], run_name="__main__")
