from data_gen_best import generate_dataset
from pipeline_utils import BASE_DIR, SEED


def main():
    df = generate_dataset(n_patients=5000, seed=SEED + 7)
    output = BASE_DIR / "master_dataset_v2_large.csv"
    df.to_csv(output, index=False)
    print(f"Generated {output.name} with shape {df.shape}")


if __name__ == "__main__":
    main()
