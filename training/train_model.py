import os
import pickle
import matplotlib.pyplot as plt

from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import VGG16
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Dense, Dropout, Flatten
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.callbacks import (
    EarlyStopping,
    ModelCheckpoint,
    ReduceLROnPlateau
)

# ==================================================
# CONFIGURATION
# ==================================================

DATASET_PATH = "./dataset"

IMG_HEIGHT = 224
IMG_WIDTH = 224

BATCH_SIZE = 16
EPOCHS = 25

MODEL_DIR = "models"
MODEL_PATH = os.path.join(MODEL_DIR, "waste_classifier.keras")

os.makedirs(MODEL_DIR, exist_ok=True)

# ==================================================
# DATA AUGMENTATION
# ==================================================

datagen = ImageDataGenerator(
    rescale=1.0 / 255,

    validation_split=0.20,

    rotation_range=20,

    width_shift_range=0.2,
    height_shift_range=0.2,

    zoom_range=0.2,

    shear_range=0.2,

    horizontal_flip=True,

    fill_mode="nearest"
)

# ==================================================
# TRAIN DATA
# ==================================================

train_generator = datagen.flow_from_directory(
    DATASET_PATH,
    target_size=(IMG_HEIGHT, IMG_WIDTH),
    batch_size=BATCH_SIZE,
    class_mode="categorical",
    subset="training",
    shuffle=True
)

# ==================================================
# VALIDATION DATA
# ==================================================

validation_generator = datagen.flow_from_directory(
    DATASET_PATH,
    target_size=(IMG_HEIGHT, IMG_WIDTH),
    batch_size=BATCH_SIZE,
    class_mode="categorical",
    subset="validation",
    shuffle=False
)

# ==================================================
# SAVE CLASS LABELS
# ==================================================

with open(
    os.path.join(MODEL_DIR, "class_names.pkl"),
    "wb"
) as file:
    pickle.dump(
        train_generator.class_indices,
        file
    )

print("\nClass Labels Saved Successfully!")

print(train_generator.class_indices)

# ==================================================
# LOAD VGG16
# ==================================================

base_model = VGG16(
    weights="imagenet",
    include_top=False,
    input_shape=(224, 224, 3)
)

# ==================================================
# FINE TUNING
# ==================================================

base_model.trainable = True

for layer in base_model.layers[:-4]:
    layer.trainable = False

print("\nTrainable Layers:")

for layer in base_model.layers:
    print(
        layer.name,
        layer.trainable
    )

# ==================================================
# BUILD MODEL
# ==================================================

model = Sequential([
    base_model,

    Flatten(),

    Dense(
        256,
        activation="relu"
    ),

    Dropout(0.5),

    Dense(
        train_generator.num_classes,
        activation="softmax"
    )
])

# ==================================================
# COMPILE MODEL
# ==================================================

model.compile(
    optimizer=Adam(
        learning_rate=1e-5
    ),
    loss="categorical_crossentropy",
    metrics=["accuracy"]
)

model.summary()

# ==================================================
# CALLBACKS
# ==================================================

early_stopping = EarlyStopping(
    monitor="val_loss",
    patience=5,
    restore_best_weights=True,
    verbose=1
)

checkpoint = ModelCheckpoint(
    MODEL_PATH,
    monitor="val_accuracy",
    save_best_only=True,
    verbose=1
)

reduce_lr = ReduceLROnPlateau(
    monitor="val_loss",
    factor=0.2,
    patience=3,
    verbose=1
)

# ==================================================
# TRAIN MODEL
# ==================================================

history = model.fit(
    train_generator,
    validation_data=validation_generator,
    epochs=EPOCHS,
    callbacks=[
        early_stopping,
        checkpoint,
        reduce_lr
    ]
)

# ==================================================
# SAVE FINAL MODEL
# ==================================================

model.save(MODEL_PATH)

print("\nModel Saved Successfully!")

# ==================================================
# EVALUATION
# ==================================================

loss, accuracy = model.evaluate(
    validation_generator
)

print(
    f"\nValidation Accuracy: {accuracy * 100:.2f}%"
)

print(
    f"Validation Loss: {loss:.4f}"
)

# ==================================================
# ACCURACY GRAPH
# ==================================================

plt.figure(figsize=(10, 5))

plt.plot(
    history.history["accuracy"],
    label="Train Accuracy"
)

plt.plot(
    history.history["val_accuracy"],
    label="Validation Accuracy"
)

plt.title(
    "Training vs Validation Accuracy"
)

plt.xlabel("Epoch")
plt.ylabel("Accuracy")

plt.legend()

plt.savefig(
    os.path.join(
        MODEL_DIR,
        "accuracy_graph.png"
    )
)

plt.show()

# ==================================================
# LOSS GRAPH
# ==================================================

plt.figure(figsize=(10, 5))

plt.plot(
    history.history["loss"],
    label="Train Loss"
)

plt.plot(
    history.history["val_loss"],
    label="Validation Loss"
)

plt.title(
    "Training vs Validation Loss"
)

plt.xlabel("Epoch")
plt.ylabel("Loss")

plt.legend()

plt.savefig(
    os.path.join(
        MODEL_DIR,
        "loss_graph.png"
    )
)

plt.show()

print("\nTraining Completed Successfully!")
