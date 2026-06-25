import os

DATASET_PATH = "./dataset"

print("\nDataset Summary\n")

total_images = 0

for class_name in os.listdir(DATASET_PATH):
    class_path = os.path.join(DATASET_PATH, class_name)

    if os.path.isdir(class_path):
        count = len(os.listdir(class_path))
        total_images += count

        print(f"{class_name:<15} : {count}")

print("\n-------------------------")
print(f"Total Images : {total_images}")
