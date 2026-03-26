import subprocess
import sys
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent

STEPS = [
    "data_gen_best.py",
    "risk_data_gen.py",
    "dep_gen.py",
    "cond_gen.py",
    "train_risk.py",
    "train_department.py",
    "train_condition.py",
    "test_risk.py",
    "test_department.py",
    "test_condition.py",
]


def main():
    for step in STEPS:
        print(f"\n=== Running {step} ===")
        result = subprocess.run([sys.executable, step], cwd=BASE_DIR)
        if result.returncode != 0:
            raise SystemExit(f"Pipeline failed at {step}")

    print("\nPipeline complete.")


if __name__ == "__main__":
    main()
