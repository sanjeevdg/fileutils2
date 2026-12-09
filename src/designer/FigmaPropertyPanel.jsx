
import React, { useState } from "react";

import {
    Box,
    Paper,
    Typography,
    Divider,
    TextField,
    InputLabel,
    Button,
    CircularProgress,
     Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,MenuItem,Checkbox
} from "@mui/material";
  
const API_BASE_URL =
    import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export default function FigmaPropertyPanel({
    selectedNode,
    onUpdateNode,
    onDeleteNode
}) {

    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    if (!selectedNode) {
        return (
            <Paper sx={{ p: 2 }}>
                <Typography color="text.secondary">
                    Select an element to view its properties.
                </Typography>
            </Paper>
        );
    }

    const {
        id,
        name,
        type,
        x,
        y,
        width,
        height,
        style = {}
    } = selectedNode;

    // Upload image to Cloudinary through FastAPI
    const handleImageUpload = async (event) => {

        const file = event.target.files?.[0];

        if (!file) return;

        setUploadError("");

        if (!file.type.startsWith("image/")) {
            setUploadError("Please select an image file.");
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setUploadError("Image must not exceed 5 MB.");
            event.target.value = "";
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        setUploading(true);

        try {

            const response = await fetch(
                `${API_BASE_URL}/api/figma-assets/upload`,
                {
                    method: "POST",
                    body: formData
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "Image upload failed."
                );
            }

            // Update the selected node's image URL
            onUpdateNode?.("image", data.image);

            // Preserve the Cloudinary public ID
            onUpdateNode?.("imageRef", data.imageRef);

            // Keep the image fill in sync
            const fills = [...(selectedNode.fills || [])];

            if (fills.length > 0) {
                fills[0] = {
                    ...fills[0],
                    image: data.image,
                    imageRef: data.imageRef,
                    type: "IMAGE"
                };

                onUpdateNode?.("fills", fills);
            }

        } catch (error) {

            console.error("Figma image upload error:", error);
            setUploadError(error.message || "Image upload failed.");

        } finally {

            setUploading(false);
            event.target.value = "";
        }
    };

    // General editable property
    const renderProperty = (
        label,
        value,
        field,
        numeric = false,
        propertyKey = field,
        onCommit = null
    ) => (
        <Box
            key={propertyKey}
            sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                py: 0.75,
                gap: 2
            }}
        >
            <Typography
                variant="body2"
                color="text.secondary"
                sx={{ minWidth: 75 }}
            >
                {label}
            </Typography>

            <TextField
                size="small"
                fullWidth
                type={numeric ? "number" : "text"}
                defaultValue={value ?? ""}
                onBlur={(event) => {
                    const rawValue = event.target.value;

                    const newValue =
                        numeric && rawValue !== ""
                            ? Number(rawValue)
                            : rawValue;

                    if (onCommit) {
                        onCommit(newValue);
                    } else {
                        onUpdateNode?.(field, newValue);
                    }
                }}
                slotProps={{
                    htmlInput: numeric ? { step: "any" } : {}
                }}
                sx={{
                    "& .MuiInputBase-input": {
                        fontSize: 13,
                        py: 0.75
                    }
                }}
            />
        </Box>
    );

    // Editable nested style property
    const renderStyleProperty = (
        label,
        styleKey,
        numeric = false
    ) => (
        renderProperty(
            label,
            style[styleKey],
            "style",
            numeric,
            `style.${styleKey}`,
            (newValue) => {
                onUpdateNode?.("style", {
                    ...style,
                    [styleKey]: newValue
                });
            }
        )
    );

    const renderImageOpacity = () => {
        const opacity = selectedNode.fills?.[0]?.opacity ?? 1;

        return (
            <Box sx={{ py: 1 }}>
                <Typography variant="body2" color="text.secondary">
                    Image Opacity: {Math.round(opacity * 100)}%
                </Typography>

                <TextField
                    fullWidth
                    size="small"
                    type="number"
                    value={Math.round(opacity * 100)}
                    slotProps={{
                        htmlInput: {
                        min: 0,
                        max: 100,
                        step: 1
                            }
                        }}
                    onChange={(event) => {
                        const percent = Math.min(
                            100,
                            Math.max(0, Number(event.target.value))
                        );

                        const fills = [...(selectedNode.fills || [])];

                        if (!fills.length) return;

                        fills[0] = {
                            ...fills[0],
                            opacity: percent / 100
                        };

                        onUpdateNode?.("fills", fills);
                    }}
                />
            </Box>
        );
    };


const renderVectorFillColor = () => {

    const fillColor =
        selectedNode.fills?.[0]?.color ||
        selectedNode.style?.backgroundColor ||
        "#000000";

    const hexToRgba = (hex) => {
        const value = hex.replace("#", "");

        return {
            r: parseInt(value.substring(0, 2), 16) / 255,
            g: parseInt(value.substring(2, 4), 16) / 255,
            b: parseInt(value.substring(4, 6), 16) / 255,
            a: 1
        };
    };

    return (
        <Box
            sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                py: 0.75,
                gap: 2
            }}
        >
            <InputLabel sx={{ fontSize: 13, color: "text.secondary" }}>
                Fill Color
            </InputLabel>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <input
                    type="color"
                    value={fillColor}
                    onChange={(event) => {

                        const newColor = event.target.value;
                        const rgba = hexToRgba(newColor);

                        // Update general fills
                        const fills = [...(selectedNode.fills || [])];

                        if (fills.length) {
                            fills[0] = {
                                ...fills[0],
                                color: newColor
                            };
                        }

                        // Update vector path paints
                        const vector = {
                            ...selectedNode.vector,
                            fill: (selectedNode.vector?.fill || []).map(
                                path => ({
                                    ...path,
                                    paints: (path.paints || []).map(
                                        paint => ({
                                            ...paint,
                                            color: rgba
                                        })
                                    )
                                })
                            )
                        };

                        // Update all representations
                        onUpdateNode?.("fills", fills);

                        onUpdateNode?.("vector", vector);

                        onUpdateNode?.("style", {
                            ...selectedNode.style,
                            backgroundColor: newColor
                        });
                    }}
                    style={{
                        width: 38,
                        height: 32,
                        border: "none",
                        padding: 0,
                        cursor: "pointer",
                        background: "transparent"
                    }}
                />

                <Typography variant="caption">
                    {fillColor}
                </Typography>
            </Box>
        </Box>
    );
};


const renderVectorOpacity = () => {

    const opacity =
        selectedNode.fills?.[0]?.opacity ??
        selectedNode.vector?.fill?.[0]?.paints?.[0]?.opacity ??
        1;

    return (
        <Box sx={{ py: 1 }}>
            <Typography variant="body2" color="text.secondary">
                Fill Opacity: {Math.round(opacity * 100)}%
            </Typography>

            <TextField
                fullWidth
                size="small"
                type="number"
                value={Math.round(opacity * 100)}
                slotProps={{
                    htmlInput: {
                        min: 0,
                        max: 100,
                        step: 1
                    }
                }}
                onChange={(event) => {

                    const percent = Math.min(
                        100,
                        Math.max(0, Number(event.target.value))
                    );

                    const newOpacity = percent / 100;

                    // Update general fills
                    const fills = [...(selectedNode.fills || [])];

                    if (fills.length) {
                        fills[0] = {
                            ...fills[0],
                            opacity: newOpacity
                        };
                    }

                    // Update vector paint opacity
                    const vector = {
                        ...selectedNode.vector,
                        fill: (selectedNode.vector?.fill || []).map(
                            path => ({
                                ...path,
                                paints: (path.paints || []).map(paint => ({
                                    ...paint,
                                    opacity: newOpacity
                                }))
                            })
                        )
                    };

                    onUpdateNode?.("fills", fills);
                    onUpdateNode?.("vector", vector);
                }}
            />
        </Box>
    );
};


    const renderColorProperty = (label, styleKey) => (
        <Box
            key={styleKey}
            sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                py: 0.75,
                gap: 2
            }}
        >
            <InputLabel sx={{ fontSize: 13, color: "text.secondary" }}>
                {label}
            </InputLabel>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <input
                    type="color"
                    value={style[styleKey] || "#000000"}
                    onChange={(event) => {
                        onUpdateNode?.("style", {
                            ...style,
                            [styleKey]: event.target.value
                        });
                    }}
                    style={{
                        width: 38,
                        height: 32,
                        border: "none",
                        padding: 0,
                        cursor: "pointer",
                        background: "transparent"
                    }}
                />

                <Typography variant="caption">
                    {style[styleKey] || "#000000"}
                </Typography>
            </Box>
        </Box>
    );

    const renderReadOnly = (label, value) => (
        <Box
            sx={{
                display: "flex",
                justifyContent: "space-between",
                py: 0.75,
                gap: 2
            }}
        >
            <Typography variant="body2" color="text.secondary">
                {label}
            </Typography>

            <Typography
                variant="body2"
                sx={{
                    fontWeight: 500,
                    textAlign: "right",
                    overflowWrap: "anywhere"
                }}
            >
                {value ?? "-"}
            </Typography>
        </Box>
    );




const renderButtonProperties = () => {

    const props = selectedNode?.props || {};
    const events = selectedNode?.events || {};
    const feedback = selectedNode?.feedback || {};

    return (
        <>
            <Typography variant="subtitle2" gutterBottom>
                Button Properties
            </Typography>

            {/* Button Text */}
            {renderProperty(
                "Text",
                selectedNode?.text || "",
                "text",
                false,
                "text",
                (newValue) => {
                    onUpdateNode?.("text", newValue);
                }
            )}

            {/* Variant */}
            <TextField
                select
                label="Variant"
                value={props.variant || "contained"}
                fullWidth
                size="small"
                onChange={(e) =>
                    onUpdateNode?.("props", {
                        ...props,
                        variant: e.target.value
                    })
                }
                sx={{ mb: 2 }}
            >
                <MenuItem value="contained">Contained</MenuItem>
                <MenuItem value="outlined">Outlined</MenuItem>
                <MenuItem value="text">Text</MenuItem>
            </TextField>

            {/* Color */}
            <TextField
                select
                label="Color"
                value={props.color || "primary"}
                fullWidth
                size="small"
                onChange={(e) =>
                    onUpdateNode?.("props", {
                        ...props,
                        color: e.target.value
                    })
                }
                sx={{ mb: 2 }}
            >
                {[
                    "primary",
                    "secondary",
                    "success",
                    "error",
                    "info",
                    "warning",
                    "inherit"
                ].map(color => (
                    <MenuItem key={color} value={color}>
                        {color}
                    </MenuItem>
                ))}
            </TextField>

            {/* Size */}
            <TextField
                select
                label="Size"
                value={props.size || "medium"}
                fullWidth
                size="small"
                onChange={(e) =>
                    onUpdateNode?.("props", {
                        ...props,
                        size: e.target.value
                    })
                }
                sx={{ mb: 2 }}
            >
                <MenuItem value="small">Small</MenuItem>
                <MenuItem value="medium">Medium</MenuItem>
                <MenuItem value="large">Large</MenuItem>
            </TextField>

            {/* Full Width */}
            <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <Checkbox
                    checked={props.fullWidth || false}
                    onChange={(e) =>
                        onUpdateNode?.("props", {
                            ...props,
                            fullWidth: e.target.checked
                        })
                    }
                />
                <Typography variant="body2">
                    Full Width
                </Typography>
            </Box>

            {/* Action */}
            <TextField
                label="Action"
                value={events.onClick || ""}
                fullWidth
                size="small"
                onChange={(e) =>
                    onUpdateNode?.("events", {
                        ...events,
                        onClick: e.target.value
                    })
                }
                sx={{ mb: 2 }}
                helperText="Action name to execute when clicked"
            />

            {/* Success Message */}
            <TextField
                label="Success Message"
                value={feedback.success || ""}
                fullWidth
                size="small"
                onChange={(e) =>
                    onUpdateNode?.("feedback", {
                        ...feedback,
                        success: e.target.value
                    })
                }
                sx={{ mb: 2 }}
            />

            {/* Error Message */}
            <TextField
                label="Error Message"
                value={feedback.error || ""}
                fullWidth
                size="small"
                onChange={(e) =>
                    onUpdateNode?.("feedback", {
                        ...feedback,
                        error: e.target.value
                    })
                }
                sx={{ mb: 2 }}
            />

            <Divider sx={{ my: 2 }} />
        </>
    );
};


const renderSelectProperties = () => {

    const props = selectedNode?.props || {};

    return (
        <>
            <Typography variant="subtitle2" gutterBottom>
                Select Properties
            </Typography>

            {/* Select Label */}
            {renderProperty(
                "Label",
                props.label,
                "props",
                false,
                "props.label",
                (newValue) => {
                    onUpdateNode?.("props", {
                        ...props,
                        label: newValue
                    });
                }
            )}

            {/* Select Options */}
            <Box sx={{ py: 1 }}>
                <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 1 }}
                >
                    Options (one per line)
                </Typography>

                <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    size="small"
                    defaultValue={(props.options || []).join("\n")}
                    onBlur={(event) => {
                        const options = event.target.value
                            .split("\n")
                            .map(option => option.trim())
                            .filter(Boolean);

                        onUpdateNode?.("props", {
                            ...props,
                            options
                        });
                    }}
                />
            </Box>

            <Divider sx={{ my: 2 }} />
        </>
    );
};


    return (
        <Paper sx={{ p: 2, height: "100%", overflowY: "auto" }}>

            <Typography variant="h6" gutterBottom>
                Figma Properties
            </Typography>

            <Divider sx={{ mb: 2 }} />

            {/* Identity */}
            <Typography variant="subtitle2">
                Identity
            </Typography>

            {renderProperty("Name", name, "name")}
            {renderReadOnly("ID", id)}
            {renderReadOnly("Type", type)}

            {type === "text" &&
                renderProperty("Text", selectedNode.text, "text")
            }

            <Divider sx={{ my: 2 }} />

            {/* Position */}
            <Typography variant="subtitle2">
                Position
            </Typography>

            {renderProperty("X", x, "x", true)}
            {renderProperty("Y", y, "y", true)}

            <Divider sx={{ my: 2 }} />

            {/* Dimensions */}
            <Typography variant="subtitle2">
                Dimensions
            </Typography>

            {renderProperty("Width", width, "width", true)}
            {renderProperty("Height", height, "height", true)}

            <Divider sx={{ my: 2 }} />

            {/* Component Properties */}
            {type === "component" && (
                <>
                    {selectedNode.componentType === "select" &&
                        renderSelectProperties()
                    }
                </>
            )}

            {type === "component" && (
                <>
                    {selectedNode.componentType === "button" &&
                        renderButtonProperties()
                    }
                </>
            )}
                
            {/* Image Properties */}
            {type === "image" && (
                <>
                    <Typography variant="subtitle2" gutterBottom>
                        Image Properties
                    </Typography>

                    <Button
                        variant="outlined"
                        component="label"
                        fullWidth
                        disabled={uploading}
                        sx={{ my: 1 }}
                    >
                        {uploading ? (
                            <>
                                <CircularProgress size={16} sx={{ mr: 1 }} />
                                Uploading...
                            </>
                        ) : (
                            "Upload / Replace Image"
                        )}

                        <input
                            type="file"
                            hidden
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={handleImageUpload}
                        />
                    </Button>

                    {uploadError && (
                        <Typography
                            variant="caption"
                            color="error"
                            sx={{ display: "block", mb: 1 }}
                        >
                            {uploadError}
                        </Typography>
                    )}

                    {renderReadOnly(
                        "Image URL",
                        selectedNode.image
                    )}

                    {renderImageOpacity()}

                    <Divider sx={{ my: 2 }} />
                </>
            )}


            {type === "vector" && (
                <>
                    <Typography variant="subtitle2" gutterBottom>
                        Vector Properties
                    </Typography>

                    {renderVectorFillColor()}
                     {renderVectorOpacity()}

                    <Divider sx={{ my: 2 }} />
                </>
            )}

            {/* Typography */}
            {type === "text" && (
                <>
                    <Typography variant="subtitle2" gutterBottom>
                        Typography
                    </Typography>

                    {renderStyleProperty("Font Family", "fontFamily")}
                    {renderStyleProperty("Font Size", "fontSize", true)}
                    {renderStyleProperty("Font Weight", "fontWeight", true)}
                    {renderStyleProperty("Font Style", "fontStyle")}
                    {renderColorProperty("Font Color", "color")}

                    <Divider sx={{ my: 2 }} />
                </>
            )}

            {/* Remaining Style */}
            <Typography variant="subtitle2" gutterBottom>
                Style
            </Typography>

            {Object.entries(style)
                .filter(([key]) =>
                    ![
                        "fontFamily",
                        "fontSize",
                        "fontWeight",
                        "fontStyle",
                        "color"
                    ].includes(key)
                )
                .map(([key, value]) =>
                    renderReadOnly(
                        key,
                        typeof value === "object"
                            ? JSON.stringify(value)
                            : String(value)
                    )
                )}

               

                <Divider sx={{ my: 3 }} />

                    {selectedNode && (
                        <Button
                            fullWidth
                            variant="contained"
                            color="error"
                            onClick={() => setDeleteDialogOpen(true)}
                        >
                            Delete Node
                        </Button>
                    )}

                    <Dialog
                        open={deleteDialogOpen}
                        onClose={() => setDeleteDialogOpen(false)}
                    >
                        <DialogTitle>Delete Figma Node?</DialogTitle>

                        <DialogContent>
                            <DialogContentText>
                                Are you sure you want to delete
                                "{selectedNode?.name || selectedNode?.type}"?
                                This change will be applied to the current design.
                            </DialogContentText>
                        </DialogContent>

                        <DialogActions>
                            <Button
                                onClick={() => setDeleteDialogOpen(false)}
                            >
                                Cancel
                            </Button>

                            <Button
                                color="error"
                                variant="contained"
                                onClick={() => {
                                    onDeleteNode?.();
                                    setDeleteDialogOpen(false);
                                }}
                            >
                                Delete
                            </Button>
                        </DialogActions>
                    </Dialog>

                        
        </Paper>
    );
}
