import React, {useState} from "react";
import {
    Box,
    Typography,
    TextField,
    Button,
    MenuItem,
    Checkbox,
    FormControlLabel,
    Paper,
    Divider,
    InputLabel,
    CircularProgress,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions
} from "@mui/material";

const API_BASE_URL =
    import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";


function FigmaNodeProperties({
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
                throw new Error(data.detail || "Image upload failed.");
            }

            onUpdateNode?.("image", data.image);
            onUpdateNode?.("imageRef", data.imageRef);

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


    // Render a basic Figma property
    const renderProperty = (
        label,
        value,
        field,
        numeric = false,
        propertyKey = field,
        onCommit = null
    ) => (
        <TextField
            fullWidth
            size="small"
            label={label}
            defaultValue={value ?? ""}
            type={numeric ? "number" : "text"}
            sx={{ mb: 2 }}
            onBlur={(e) => {
                const newValue = e.target.value;

                if (newValue !== String(value ?? "")) {
                    const finalValue = numeric
                        ? Number(newValue)
                        : newValue;

                    if (onCommit) {
                        onCommit(finalValue);
                    } else {
                        onUpdateNode?.(propertyKey, finalValue);
                    }
                }
            }}
        />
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

    // Read-only property
    const renderReadOnly = (label, value) => (
        <TextField
            fullWidth
            size="small"
            label={label}
            value={value ?? ""}
            InputProps={{ readOnly: true }}
            sx={{ mb: 2 }}
        />
    );


    // Update image fill opacity
    const renderImageOpacity = () => {
        const fills = [...(selectedNode.fills || [])];
        const opacity = fills[0]?.opacity ?? 1;

        return (
            <TextField
                fullWidth
                size="small"
                type="number"
                label="Image Opacity (0–1)"
                value={opacity}
                inputProps={{ min: 0, max: 1, step: 0.1 }}
                sx={{ mb: 2 }}
                onChange={(e) => {
                    const newFills = [...fills];

                    if (newFills.length > 0) {
                        newFills[0] = {
                            ...newFills[0],
                            opacity: Number(e.target.value)
                        };

                        onUpdateNode?.("fills", newFills);
                    }
                }}
            />
        );
    };

    // Update vector fill color
    const renderVectorFillColor = () => {
        const fills = selectedNode.fills || [];

        const currentColor =
            fills[0]?.color ||
            style.backgroundColor ||
            "#000000";

        return (
            <TextField
                fullWidth
                size="small"
                label="Vector Fill Color"
                value={currentColor}
                sx={{ mb: 2 }}
                onChange={(e) => {
                    const color = e.target.value;

                    const newFills = [...fills];

                    if (newFills.length > 0) {
                        newFills[0] = {
                            ...newFills[0],
                            color
                        };
                    }

                    onUpdateNode?.("fills", newFills);

                    onUpdateNode?.("style", {
                        ...style,
                        backgroundColor: color
                    });
                }}
            />
        );
    };

    // Update vector opacity
    const renderVectorOpacity = () => {
        const fills = selectedNode.fills || [];
        const opacity = fills[0]?.opacity ?? 1;

        return (
            <TextField
                fullWidth
                size="small"
                type="number"
                label="Vector Opacity (0–1)"
                value={opacity}
                inputProps={{ min: 0, max: 1, step: 0.1 }}
                sx={{ mb: 2 }}
                onChange={(e) => {
                    const newFills = [...fills];

                    if (newFills.length > 0) {
                        newFills[0] = {
                            ...newFills[0],
                            opacity: Number(e.target.value)
                        };

                        onUpdateNode?.("fills", newFills);
                    }
                }}
            />
        );
    };

     // Update text/style color
    const renderColorProperty = (label, field) => (
        <TextField
            fullWidth
            size="small"
            label={label}
            type="color"
            value={style[field] || "#000000"}
            sx={{ mb: 2 }}
            onChange={(e) => {
                onUpdateNode?.("style", {
                    ...style,
                    [field]: e.target.value
                });
            }}
        />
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

                {renderProperty(
                    "Text",
                    selectedNode?.text || "",
                    "text"
                )}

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

                <FormControlLabel
                    control={
                        <Checkbox
                            checked={Boolean(props.fullWidth)}
                            onChange={(e) =>
                                onUpdateNode?.("props", {
                                    ...props,
                                    fullWidth: e.target.checked
                                })
                            }
                        />
                    }
                    label="Full Width"
                />

                <Divider sx={{ my: 2 }} />

                <Typography variant="subtitle2" gutterBottom>
                    Button Action
                </Typography>

                <TextField
                    label="On Click Action"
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
                />

                <Typography variant="subtitle2" gutterBottom>
                    Feedback
                </Typography>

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
        <Paper
            sx={{
                p: 2,
                height: "100%",
                overflowY: "auto"
            }}
        >
            <Typography variant="h6">
                Figma Properties
            </Typography>

            <Divider sx={{ my: 2 }} />

            {/* Identity */}
            <Typography variant="subtitle2" gutterBottom>
                Identity
            </Typography>

            {renderProperty("Name", name, "name")}

            {renderReadOnly("ID", id)}
            {renderReadOnly("Type", type)}

            <Divider sx={{ my: 2 }} />

            {/* Position */}
            <Typography variant="subtitle2" gutterBottom>
                Position
            </Typography>

            <Box sx={{ display: "flex", gap: 1 }}>
                <Box sx={{ flex: 1 }}>
                    {renderProperty("X", x, "x", true)}
                </Box>

                <Box sx={{ flex: 1 }}>
                    {renderProperty("Y", y, "y", true)}
                </Box>
            </Box>

            {/* Dimensions */}
            <Typography variant="subtitle2" gutterBottom>
                Dimensions
            </Typography>

            <Box sx={{ display: "flex", gap: 1 }}>
                <Box sx={{ flex: 1 }}>
                    {renderProperty(
                        "Width",
                        width,
                        "width",
                        true
                    )}
                </Box>

                <Box sx={{ flex: 1 }}>
                    {renderProperty(
                        "Height",
                        height,
                        "height",
                        true
                    )}
                </Box>
            </Box>

            <Divider sx={{ my: 2 }} />

           {type === "component" &&
                selectedNode.componentType === "button" &&
                renderButtonProperties()
            }

            {type === "component" &&
                selectedNode.componentType === "select" &&
                renderSelectProperties()
            }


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

                    {renderReadOnly("Image URL", selectedNode.image)}

                    {renderImageOpacity()}

                    <Divider sx={{ my: 2 }} />
                </>
            )}

            {/* Vector Properties */}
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

                    {renderProperty(
                        "Text",
                        selectedNode.text,
                        "text"
                    )}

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

            <Button
                fullWidth
                variant="contained"
                color="error"
                onClick={() => setDeleteDialogOpen(true)}
            >
                Delete Node
            </Button>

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
                            onDeleteNode?.(id);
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



export default function PropertyPanel({
    widget,
    onChange,
    onDelete,
    entityMetadata = {},
    availableActions,
    onSelectWidget,

    // Figma properties
    selectedNode,
    onUpdateNode,
    onDeleteNode

}) {


        // Figma Designer property panel
    if (onUpdateNode || onDeleteNode) {
        return (
            <FigmaNodeProperties
                selectedNode={selectedNode}
                onUpdateNode={onUpdateNode}
                onDeleteNode={onDeleteNode}
            />
        );
    }









    
    if (!widget) {
        return (
            <Box
                sx={{
                    p: 2,
                    borderLeft: "1px solid #ddd",
                    height: "100%"
                }}
            >
                <Typography variant="h6">
                    Properties
                </Typography>

                <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 2 }}
                >
                    Select a widget on the canvas.
                </Typography>
            </Box>
        );
    }

    const source = widget.source || {};

    const detail = source.detail || {};

    const detailFields =  entityMetadata[detail.entity] || [];


    const chart = widget.chart || {};

const availableEntities =
    Object.keys(entityMetadata);


const defaultEntity =
    availableEntities[0] || "";

const widgetProps =
    widget.props || {};

const availableEntityFields =
    entityMetadata[
        widgetProps.formEntity || defaultEntity
    ] || [];


const tableFields =
    entityMetadata[source.entity] || [];


const chartEntity =
    chart.entity || availableEntities[0] || "";


const availableFields =
    entityMetadata[chartEntity] || [];


const layout = widget.layout || {
    xs: 12,
    md: 6
};

const updateLayout = (property, value) => {
    onChange("layout", {
        ...layout,
        [property]: Number(value)
    });
};





    /*
     * STAT-specific values
     */

  //  const source = widget.source || {};

    const updateSource = (property, value) => {
        onChange("source", {
            ...source,
            [property]: value
        });
    };

  //  const chart = widget.chart || {};

    const updateChart = (property, value) => {
        onChange("chart", {
            ...chart,
            [property]: value
        });
    };

//console.log("DESIGNER CONFIG:", designerConfig);
console.log("ENTITY METADATA:", entityMetadata);
//console.log("DESIGNER SELECTED RECORD:", selectedRecord);

//console.log("PROPERTY PANEL WIDGET:", selectedWidget);
console.log("PROPERTY PANEL ENTITY METADATA:", entityMetadata);
console.log(
    "PROPERTY PANEL ENTITY NAMES:",
    Object.keys(entityMetadata || {})
);


/*
<Box
            sx={{
                p: 2,
                borderLeft: "1px solid #ddd",
                height: "100%",
                overflow: "auto"
            }}
        >

    return (
  */    



return (
    <Box
        sx={{
            p: 1.25,
            borderLeft: "1px solid #ddd",
            height: "100%",
            overflow: "auto",
            bgcolor: "#fafafa",

            // --------------------------------
            // TEXT FIELDS AND SELECT CONTROLS
            // --------------------------------

            "& .MuiFormControl-root": {
                marginBottom: "8px !important"
            },

            "& .MuiInputBase-root:not(.MuiInputBase-multiline)": {
                minHeight: 36,
                fontSize: 13
            },

            "& .MuiInputBase-input": {
                fontSize: 13,
                padding: "7px 10px"
            },

            "& .MuiSelect-select": {
                fontSize: 13,
                padding: "7px 32px 7px 10px !important"
            },

            "& .MuiInputLabel-root": {
                fontSize: 12
            },

            "& .MuiMenuItem-root": {
                fontSize: 13,
                minHeight: 30
            },

            // --------------------------------
            // TYPOGRAPHY
            // --------------------------------

            "& .MuiTypography-h6": {
                fontSize: 16,
                fontWeight: 600,
                marginBottom: 8
            },

            "& .MuiTypography-subtitle1": {
                fontSize: 13,
                fontWeight: 600,
                marginTop: "12px !important",
                marginBottom: "6px !important"
            },

            "& .MuiTypography-subtitle2": {
                fontSize: 13,
                fontWeight: 600
            },

            "& .MuiTypography-body1": {
                fontSize: 13
            },

            "& .MuiTypography-body2": {
                fontSize: 12.5
            },

            // --------------------------------
            // CHECKBOXES
            // --------------------------------

            "& .MuiCheckbox-root": {
                padding: "4px"
            },

            "& .MuiCheckbox-root .MuiSvgIcon-root": {
                fontSize: 19
            },

            // --------------------------------
            // BUTTONS
            // --------------------------------

            "& .MuiButton-root": {
                fontSize: 12,
                minHeight: 30,
                padding: "4px 10px",
                textTransform: "none"
            }
        }}
    >

            <Typography variant="h6" gutterBottom>
                Properties
            </Typography>


            {/* TYPE */}

            <Typography
                variant="caption"
                color="text.secondary"
            >
                Type
            </Typography>

            <Typography sx={{ mb: 2 }}>
                {widget.type}
            </Typography>


            {/* TITLE */}

            <TextField
                label="Title"
                value={widget.title || ""}
                fullWidth
                size="small"
                onChange={(e) =>
                    onChange("title", e.target.value)
                }
                sx={{ mb: 2 }}
            />


            {/* ID */}

            <TextField
                label="ID"
                value={widget.id || ""}
                fullWidth
                size="small"
                disabled
                sx={{ mb: 3 }}
            />





            {/* -------------------------------- */}
            {/* FIGMA GEOMETRY PROPERTIES */}
            {/* -------------------------------- */}

            {(
                widget.x !== undefined ||
                widget.y !== undefined ||
                widget.width !== undefined ||
                widget.height !== undefined
            ) && (
                <>
                    <Typography
                        variant="subtitle2"
                        sx={{ mb: 1 }}
                    >
                        Position & Size
                    </Typography>

                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: 1,
                            mb: 2
                        }}
                    >
                        {["x", "y", "width", "height"].map((property) => (
                            <TextField
                                key={property}
                                label={property.toUpperCase()}
                                type="number"
                                size="small"
                                value={widget[property] ?? ""}
                                onChange={(e) =>
                                    onChange(property, Number(e.target.value))
                                }
                            />
                        ))}
                    </Box>
                </>
            )}





            {/* -------------------------------- */}
            {/* TYPOGRAPHY PROPERTIES */}
            {/* -------------------------------- */}

            {widget.type === "typography" && (
                <>
                    <Typography
                        variant="subtitle2"
                        sx={{ mb: 1 }}
                    >
                        Typography Properties
                    </Typography>

                    {/* TEXT */}

                    <TextField
                        label="Text"
                        value={widget.text || ""}
                        fullWidth
                        multiline
                        minRows={2}
                        size="small"
                        onChange={(e) =>
                            onChange("text", e.target.value)
                        }
                        sx={{ mb: 2 }}
                    />

                    {/* VARIANT */}

                    <TextField
                        select
                        label="Variant"
                        value={widget.props?.variant || "body1"}
                        fullWidth
                        size="small"
                        onChange={(e) =>
                            onChange("props", {
                                ...(widget.props || {}),
                                variant: e.target.value
                            })
                        }
                        sx={{ mb: 2 }}
                    >
                        <MenuItem value="h1">h1</MenuItem>
                        <MenuItem value="h2">h2</MenuItem>
                        <MenuItem value="h3">h3</MenuItem>
                        <MenuItem value="h4">h4</MenuItem>
                        <MenuItem value="h5">h5</MenuItem>
                        <MenuItem value="h6">h6</MenuItem>
                        <MenuItem value="subtitle1">subtitle1</MenuItem>
                        <MenuItem value="subtitle2">subtitle2</MenuItem>
                        <MenuItem value="body1">body1</MenuItem>
                        <MenuItem value="body2">body2</MenuItem>
                        <MenuItem value="caption">caption</MenuItem>
                    </TextField>

                    {/* ALIGNMENT */}

                    <TextField
                        select
                        label="Alignment"
                        value={widget.props?.align || "left"}
                        fullWidth
                        size="small"
                        onChange={(e) =>
                            onChange("props", {
                                ...(widget.props || {}),
                                align: e.target.value
                            })
                        }
                        sx={{ mb: 3 }}
                    >
                        <MenuItem value="left">Left</MenuItem>
                        <MenuItem value="center">Center</MenuItem>
                        <MenuItem value="right">Right</MenuItem>
                    </TextField>
                </>
            )}


            {/* -------------------------------- */}
            {/* BUTTON PROPERTIES */}
            {/* -------------------------------- */}

            {widget.type === "button" && (
                <>
                    <Typography
                        variant="subtitle2"
                        sx={{ mb: 1 }}
                    >
                        Button Properties
                    </Typography>

                    {/* TEXT */}

                    <TextField
                        label="Text"
                        value={widget.text || ""}
                        fullWidth
                        size="small"
                        onChange={(e) =>
                            onChange("text", e.target.value)
                        }
                        sx={{ mb: 2 }}
                    />

                    {/* VARIANT */}

                    <TextField
                        select
                        label="Variant"
                        value={widget.props?.variant || "contained"}
                        fullWidth
                        size="small"
                        onChange={(e) =>
                            onChange("props", {
                                ...(widget.props || {}),
                                variant: e.target.value
                            })
                        }
                        sx={{ mb: 2 }}
                    >
                        <MenuItem value="contained">
                            contained
                        </MenuItem>

                        <MenuItem value="outlined">
                            outlined
                        </MenuItem>

                        <MenuItem value="text">
                            text
                        </MenuItem>
                    </TextField>








                    {/* COLOR */}

                        <TextField
                            select
                            label="Color"
                            value={widget.props?.color || "primary"}
                            fullWidth
                            size="small"
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    color: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        >
                            <MenuItem value="primary">Primary</MenuItem>
                            <MenuItem value="secondary">Secondary</MenuItem>
                            <MenuItem value="success">Success</MenuItem>
                            <MenuItem value="error">Error</MenuItem>
                            <MenuItem value="info">Info</MenuItem>
                            <MenuItem value="warning">Warning</MenuItem>
                            <MenuItem value="inherit">Inherit</MenuItem>
                        </TextField>








                    
                    {/* SIZE */}

                    <TextField
                        select
                        label="Size"
                        value={widget.props?.size || "medium"}
                        fullWidth
                        size="small"
                        onChange={(e) =>
                            onChange("props", {
                                ...(widget.props || {}),
                                size: e.target.value
                            })
                        }
                        sx={{ mb: 2 }}
                    >
                        <MenuItem value="small">
                            small
                        </MenuItem>

                        <MenuItem value="medium">
                            medium
                        </MenuItem>

                        <MenuItem value="large">
                            large
                        </MenuItem>
                    </TextField>

                    {/* FULL WIDTH */}

                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            mb: 3
                        }}
                    >
                        <Checkbox
                            checked={widget.props?.fullWidth || false}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    fullWidth: e.target.checked
                                })
                            }
                        />

                        <Typography variant="body2">
                            Full Width
                        </Typography>
                    </Box>



                    {/* ACTION */}

                    <TextField
                        select
                        label="Action"
                        value={widget.events?.onClick || ""}
                        fullWidth
                        size="small"
                        onChange={(e) =>
                            onChange("events", {
                                ...(widget.events || {}),
                                onClick: e.target.value
                            })
                        }
                        sx={{ mb: 3 }}
                    >
                        <MenuItem value="">
                            None
                        </MenuItem>

                        {availableActions.map((action) => (
                            <MenuItem key={action.name} value={action.name}>
                                {action.name}
                            </MenuItem>
                        ))}
                    </TextField>

                    {/* SUCCESS MESSAGE */}

                    <TextField
                        label="Success Message"
                        value={widget.feedback?.success || ""}
                        fullWidth
                        size="small"
                        onChange={(e) =>
                            onChange("feedback", {
                                ...(widget.feedback || {}),
                                success: e.target.value
                            })
                        }
                        sx={{ mb: 2 }}
                    />
                    {/* ERROR MESSAGE */}

                    <TextField
                        label="Error Message"
                        value={widget.feedback?.error || ""}
                        fullWidth
                        size="small"
                        onChange={(e) =>
                            onChange("feedback", {
                                ...(widget.feedback || {}),
                                error: e.target.value
                            })
                        }
                        sx={{ mb: 2 }}
                    />
                </>
            )}












            {/* -------------------------------- */}
            {/* STAT PROPERTIES */}
            {/* -------------------------------- */}

          {widget.type === "stat" && (

    <>

        <Typography
            variant="subtitle2"
            sx={{ mb: 1 }}
        >
            Data Source
        </Typography>

        {/* ENTITY */}

        <TextField
            select
            label="Entity"
            value={source.entity || ""}
            fullWidth
            size="small"
            onChange={(e) => {

                const entity = e.target.value;

                    onChange("source", {
                        ...source,
                        entity,
                        field: ""
                    });

            }}
            sx={{ mb: 2 }}
        >

            {availableEntities.map((entity) => (

                <MenuItem
                    key={entity}
                    value={entity}
                >
                    {entity}
                </MenuItem>

            ))}

        </TextField>


        {/* AGGREGATE */}

        <TextField
            select
            label="Aggregate"
            value={source.aggregate || "count"}
            fullWidth
            size="small"
            onChange={(e) => {

                const aggregate = e.target.value;

                 onChange("source", {
                    ...source,
                    aggregate,
                    field: aggregate === "count"
                        ? ""
                        : source.field || ""
                });

            }}
            sx={{ mb: 2 }}
        >

            <MenuItem value="count">
                count
            </MenuItem>

            <MenuItem value="sum">
                sum
            </MenuItem>

            <MenuItem value="avg">
                average
            </MenuItem>

            <MenuItem value="min">
                minimum
            </MenuItem>

            <MenuItem value="max">
                maximum
            </MenuItem>

        </TextField>


        {/* FIELD */}

        {source.aggregate !== "count" && (

            <TextField
                select
                label="Field"
                value={source.field || ""}
                fullWidth
                size="small"
                onChange={(e) =>
                    updateSource(
                        "field",
                        e.target.value
                    )
                }
                sx={{ mb: 3 }}
            >

                {(
                    entityMetadata?.[source.entity] || []
                ).map((field) => (

                    <MenuItem
                        key={field.name}
                        value={field.name}
                    >
                        {field.label || field.name}
                    </MenuItem>

                ))}

            </TextField>

        )}

    </>
)}

        {widget.type === "chart" && (
            <>
                <Typography
                    variant="subtitle1"
                    sx={{ mt: 3, mb: 1 }}
                >
                    Chart Properties
                </Typography>

                {/* Entity */}
                <TextField
                    select
                    fullWidth
                    label="Entity"
                    value={chart.entity || "orders"}
                    onChange={(e) =>
                        updateChart(
                            "entity",
                            e.target.value
                        )
                    }
                    sx={{ mb: 2 }}
                >
                    {availableEntities.map((entity) => (
                        <MenuItem
                            key={entity}
                            value={entity}
                        >
                            {entity}
                        </MenuItem>
                    ))}
                </TextField>

                {/* Chart Type */}
                <TextField
                    select
                    fullWidth
                    label="Chart Type"
                    value={chart.type || "bar"}
                    onChange={(e) =>
                        updateChart(
                            "type",
                            e.target.value
                        )
                    }
                    sx={{ mb: 2 }}
                >
                    <MenuItem value="bar">
                        Bar
                    </MenuItem>

                    <MenuItem value="line">
                        Line
                    </MenuItem>
                      <MenuItem value="pie">
                        Pie
                    </MenuItem>
                </TextField>

                {/* X Axis */}
                <TextField
                    select
                    fullWidth
                    label="X Axis"
                    value={chart.x || availableFields[0] || ""}
                    onChange={(e) =>
                        updateChart("x", e.target.value)
                    }
                    sx={{ mb: 2 }}
                >
                    {availableFields.map((field) => (
                        <MenuItem
                            key={field.name}
                            value={field.name}
                        >
                            {field.label}
                        </MenuItem>
                    ))}
                </TextField>

                {/* Y Axis */}
                <TextField
                    select
                    fullWidth
                    label="Y Axis"
                    value={chart.y || availableFields[0] || ""}
                    onChange={(e) =>
                        updateChart("y", e.target.value)
                    }
                >
                    {availableFields.map((field) => (
                        <MenuItem
                            key={field.name}
                            value={field.name}
                        >
                            {field.label}
                        </MenuItem>
                    ))}
                </TextField>
            </>
        )}


        {widget.type === "table" && (
            <>
                <Typography
                    variant="subtitle1"
                    sx={{
                        mt: 3,
                        mb: 1
                    }}
                >
                    Table Properties
                </Typography>

                {/* Entity */}

                <TextField
                    select
                    fullWidth
                    label="Entity"
                    value={source.entity || "orders"}
                    onChange={(e) => {

                        const entity =
                            e.target.value;

                        const defaultColumns =
                            entity === "customers"
                                ? [
                                    {
                                        field: "id",
                                        label: "Customer ID",
                                        format: "number"
                                    },
                                    {
                                        field: "first_name",
                                        label: "First Name",
                                        format: "none"
                                    },
                                    {
                                        field: "age",
                                        label: "Age",
                                        format: "number"
                                    }
                                ]
                                : [
                                    {
                                        field: "id",
                                        label: "Order ID",
                                        format: "number"
                                    },
                                    {
                                        field: "order_date",
                                        label: "Order Date",
                                        format: "date"
                                    },
                                    {
                                        field: "amount",
                                        label: "Amount",
                                        format: "currency"
                                    }
                                ];

                        onChange("source", {
                            ...source,
                            entity,
                            columns: defaultColumns
                        });

                    }}
                    sx={{ mb: 2 }}
                >
                    {availableEntities.map((entity) => (
                        <MenuItem
                            key={entity}
                            value={entity}
                        >
                            {entity}
                        </MenuItem>
                    ))}
                </TextField>


                {/* Columns */}

                <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 1 }}
                >
                    Columns
                </Typography>

                {tableFields.map((field) => {

                    const column =
                        (source.columns || []).find(
                            item =>
                                typeof item === "string"
                                    ? item === field.name
                                    : item.field === field.name
                        );

                    const checked = Boolean(column);

                    return (
                        <Box
                            key={field.name}
                            sx={{
                                mb: 1
                            }}
                        >

                            <Box
                                sx={{
                                    display: "flex",
                                    alignItems: "center"
                                }}
                            >

                                <Checkbox
                                    checked={checked}
                                    onChange={(e) => {

                                        const currentColumns =
                                            source.columns || [];

                                        let newColumns;

                                        if (e.target.checked) {

                                            newColumns = [
                                                ...currentColumns,
                                                {
                                                    field: field.name,
                                                    label: field.label
                                                }
                                            ];

                                        } else {

                                            newColumns =
                                                currentColumns.filter(
                                                    item =>
                                                        typeof item === "string"
                                                            ? item !== field.name
                                                            : item.field !== field.name
                                                );
                                        }

                                        onChange("source", {
                                            ...source,
                                            columns: newColumns
                                        });

                                    }}
                                />

                                <Typography>
                                    {field.label}
                                </Typography>

                            </Box>


                            {checked && (
                                <>
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Column Label"
                                    value={
                                        typeof column === "string"
                                            ? column
                                            : column.label || field
                                    }
                                    onChange={(e) => {

                                        const newColumns =
                                            (source.columns || []).map(
                                                item => {

                                                    if (
                                                        typeof item === "string"
                                                    ) {
                                                        if (item === field) {
                                                            return {
                                                                field,
                                                                label:
                                                                    e.target.value
                                                            };
                                                        }

                                                        return item;
                                                    }

                                                    if (
                                                        item.field === field
                                                    ) {
                                                        return {
                                                            ...item,
                                                            label:
                                                                e.target.value
                                                        };
                                                    }

                                                    return item;
                                                }
                                            );

                                        onChange("source", {
                                            ...source,
                                            columns: newColumns
                                        });

                                    }}
                                    sx={{
                                        ml: 6,
                                        mb: 1
                                    }}
                                />

                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Format"
                                    value={
                                        typeof column === "string"
                                            ? "none"
                                            : column.format || "none"
                                    }
                                    onChange={(e) => {

                                        const newColumns =
                                            (source.columns || []).map(
                                                item => {

                                                    if (
                                                        typeof item === "string"
                                                    ) {
                                                        if (item === field) {
                                                            return {
                                                                field,
                                                                label: item,
                                                                format:
                                                                    e.target.value
                                                            };
                                                        }

                                                        return item;
                                                    }

                                                    if (
                                                        item.field === field
                                                    ) {
                                                        return {
                                                            ...item,
                                                            format:
                                                                e.target.value
                                                        };
                                                    }

                                                    return item;
                                                }
                                            );

                                        onChange("source", {
                                            ...source,
                                            columns: newColumns
                                        });

                                    }}
                                    sx={{
                                        ml: 6,
                                        mb: 1
                                    }}
                                >
                                    <MenuItem value="none">
                                        None
                                    </MenuItem>

                                    <MenuItem value="number">
                                        Number
                                    </MenuItem>

                                    <MenuItem value="currency">
                                        Currency
                                    </MenuItem>

                                    <MenuItem value="date">
                                        Date
                                    </MenuItem>
                                </TextField>    

                                  </>

                            )}

                        </Box>
                    );
                })}


                {/* Rows */}

                <TextField
                    select
                    fullWidth
                    label="Rows"
                    value={source.limit || 10}
                    onChange={(e) =>
                        updateSource(
                            "limit",
                            Number(e.target.value)
                        )
                    }
                    sx={{ mt: 2 }}
                >
                    <MenuItem value={5}>
                        5
                    </MenuItem>

                    <MenuItem value={10}>
                        10
                    </MenuItem>

                    <MenuItem value={25}>
                        25
                    </MenuItem>

                    <MenuItem value={50}>
                        50
                    </MenuItem>
                </TextField>
            </>
        )}

{/* -------------------------------- */}
{/* EDITABLE DATA GRID */}
{/* -------------------------------- */}
{/* -------------------------------- */}
{/* COLUMNS */}
{/* -------------------------------- */}


{widget.type === "editable_datagrid" && (



<>
<Box sx={{ mb: 2 }}>
    <FormControlLabel
        control={
            <Checkbox
                checked={source.editable !== false}
                onChange={(e) =>
                    updateSource("editable", e.target.checked)
                }
            />
        }
        label="Enable Editing"
    />
</Box>


{/* Entity */}

                                <TextField
                                    select
                                    fullWidth
                                    label="Entity"
                                    value={source.entity || ""}
                                    onChange={(e) => {

                                        const entity = e.target.value;

                                        const fields =
                                            entityMetadata[entity] || [];

                                        const defaultColumns =
                                            fields.map(field => ({
                                                field: field.name,
                                                label:
                                                    field.label ||
                                                    field.name
                                            }));

                                        onChange("source", {
                                            ...source,
                                            entity,
                                            columns: defaultColumns
                                        });

                                    }}
                                    sx={{ mb: 2 }}
                                >
                                    {availableEntities.map((entity) => (
                                        <MenuItem
                                            key={entity}
                                            value={entity}
                                        >
                                            {entity}
                                        </MenuItem>
                                    ))}
                                </TextField>

<Typography
    variant="body2"
    color="text.secondary"
    sx={{ mb: 1 }}
>
    Columns
</Typography>

{tableFields.map((field) => {

    const column = (source.columns || []).find(
        item =>
            typeof item === "string"
                ? item === field.name
                : item.field === field.name
    );

    const checked = Boolean(column);

    const columnConfig =
        typeof column === "string"
            ? { field: column, label: field.label || field.name }
            : column || {};

    const updateColumn = (updates) => {

        const currentColumns = source.columns || [];

        const newColumns = currentColumns.map(item => {

            const itemField =
                typeof item === "string" ? item : item.field;

            if (itemField !== field.name) return item;

            return {
                ...columnConfig,
                ...updates
            };

        });

        onChange("source", {
            ...source,
            columns: newColumns
        });
    };

    return (
        <Box
            key={field.name}
            sx={{
                mb: 2,
                pb: 2,
                borderBottom: "1px solid",
                borderColor: "divider"
            }}
        >




            {/* Column Selection */}

            <Box
                sx={{
                    display: "flex",
                    alignItems: "center"
                }}
            >




                <Checkbox
                    checked={checked}
                    onChange={(e) => {

                        const currentColumns =
                            source.columns || [];

                        let newColumns;

                        if (e.target.checked) {

                            newColumns = [
                                ...currentColumns,
                                {
                                    field: field.name,
                                    label: field.label || field.name,
                                    editable: true,
                                    editor: "text"
                                }
                            ];

                        } else {

                            newColumns = currentColumns.filter(
                                item =>
                                    (typeof item === "string"
                                        ? item
                                        : item.field) !== field.name
                            );
                        }

                        onChange("source", {
                            ...source,
                            columns: newColumns
                        });

                    }}
                />

                <Typography>
                    {field.label || field.name}
                </Typography>

            </Box>


            {/* Column Configuration */}

            {checked && (

                <Box sx={{ pl: 5 }}>

                    {/* Editable */}

                    <FormControlLabel
                        control={
                            <Checkbox
                                size="small"
                                checked={
                                    columnConfig.editable !== false
                                }
                                onChange={(e) =>
                                    updateColumn({
                                        editable: e.target.checked
                                    })
                                }
                            />
                        }
                        label="Editable"
                    />


                    {/* Editor Type */}

                    <TextField
                        select
                        fullWidth
                        size="small"
                        label="Editor Type"
                        value={columnConfig.editor || "text"}
                        disabled={columnConfig.editable === false}
                        onChange={(e) =>
                            updateColumn({
                                editor: e.target.value
                            })
                        }
                        sx={{ mt: 1, mb: 1 }}
                    >

                        <MenuItem value="text">
                            Text Field
                        </MenuItem>

                        <MenuItem value="number">
                            Number Field
                        </MenuItem>

                        <MenuItem value="multiline">
                            Multiline Text Field
                        </MenuItem>

                        <MenuItem value="select">
                            Select
                        </MenuItem>

                        <MenuItem value="checkbox">
                            Checkbox
                        </MenuItem>

                        <MenuItem value="date">
                            Date Picker
                        </MenuItem>

                        <MenuItem value="image">
                            Image Editor
                        </MenuItem>

                    </TextField>


                    {/* Select Options */}

                    {columnConfig.editor === "select" && (

                        <TextField
                            fullWidth
                            size="small"
                            label="Options (comma separated)"
                            value={(columnConfig.options || [])
                                .map(option =>
                                    typeof option === "object"
                                        ? option.value
                                        : option
                                )
                                .join(", ")}
                            onChange={(e) =>
                                updateColumn({
                                    options: e.target.value
                                        .split(",")
                                        .map(value => value.trim())
                                        .filter(Boolean)
                                })
                            }
                            sx={{ mb: 1 }}
                        />

                    )}


                    {/* Image Limit */}

                    {columnConfig.editor === "image" && (

                        <TextField
                            fullWidth
                            size="small"
                            type="number"
                            label="Maximum Images"
                            value={columnConfig.maxImages || 10}
                            onChange={(e) =>
                                updateColumn({
                                    maxImages: Number(e.target.value)
                                })
                            }
                        />

                    )}

                </Box>

            )}

        </Box>
    );
})}


</>


    )}




            {widget.type === "datagrid" && (
                            <>
                                <Typography
                                    variant="subtitle1"
                                    sx={{
                                        mt: 3,
                                        mb: 1
                                    }}
                                >
                                    Data Grid Properties
                                </Typography>

                                {/* Entity */}

                                <TextField
                                    select
                                    fullWidth
                                    label="Entity"
                                    value={source.entity || ""}
                                    onChange={(e) => {

                                        const entity = e.target.value;

                                        const fields =
                                            entityMetadata[entity] || [];

                                        const defaultColumns =
                                            fields.map(field => ({
                                                field: field.name,
                                                label:
                                                    field.label ||
                                                    field.name
                                            }));

                                        onChange("source", {
                                            ...source,
                                            entity,
                                            columns: defaultColumns
                                        });

                                    }}
                                    sx={{ mb: 2 }}
                                >
                                    {availableEntities.map((entity) => (
                                        <MenuItem
                                            key={entity}
                                            value={entity}
                                        >
                                            {entity}
                                        </MenuItem>
                                    ))}
                                </TextField>


                                {/* Columns */}

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{ mb: 1 }}
                                >
                                    Columns
                                </Typography>

                                {tableFields.map((field) => {

                                    const column =
                                        (source.columns || []).find(
                                            item =>
                                                typeof item === "string"
                                                    ? item === field.name
                                                    : item.field === field.name
                                        );

                                    const checked = Boolean(column);

                                    return (
                                        <Box
                                            key={field.name}
                                            sx={{
                                                display: "flex",
                                                alignItems: "center",
                                                mb: 1
                                            }}
                                        >
                                            <Checkbox
                                                checked={checked}
                                                onChange={(e) => {

                                                    const currentColumns =
                                                        source.columns || [];

                                                    let newColumns;

                                                    if (e.target.checked) {

                                                        newColumns = [
                                                            ...currentColumns,
                                                            {
                                                                field: field.name,
                                                                label:
                                                                    field.label ||
                                                                    field.name
                                                            }
                                                        ];

                                                    } else {

                                                        newColumns =
                                                            currentColumns.filter(
                                                                item =>
                                                                    typeof item === "string"
                                                                        ? item !== field.name
                                                                        : item.field !== field.name
                                                            );
                                                    }

                                                    onChange("source", {
                                                        ...source,
                                                        columns: newColumns
                                                    });

                                                }}
                                            />

                                            <Typography>
                                                {field.label || field.name}
                                            </Typography>

                                        </Box>
                                    );
                                })}

                                                            
                            {/* ================================
                                DETAIL ROWS CONFIGURATION
                            ================================ */}

                            <Typography
                                variant="subtitle1"
                                sx={{ mt: 3, mb: 1 }}
                            >
                                Expandable Detail Rows
                            </Typography>

                            {/* Enable Detail Rows */}

                            <Box
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    mb: 2
                                }}
                            >
                                <Checkbox
                                    checked={Boolean(source.detail)}
                                    onChange={(e) => {

                                        if (e.target.checked) {

                                            onChange("source", {
                                                ...source,
                                                detail: {
                                                    entity: "",
                                                    foreignKey: "",
                                                    parentKey: "id",
                                                    title: "Details",
                                                    columns: []
                                                }
                                            });

                                        } else {

                                            const updatedSource = { ...source };
                                            delete updatedSource.detail;

                                            onChange("source", updatedSource);
                                        }

                                    }}
                                />

                                <Typography>
                                    Enable Detail Rows
                                </Typography>
                            </Box>

                            {source.detail && (
                                <Box
                                    sx={{
                                        border: "1px solid",
                                        borderColor: "divider",
                                        borderRadius: 1,
                                        p: 2,
                                        mb: 2
                                    }}
                                >

                                    {/* Detail Entity */}

                                    <TextField
                                        select
                                        fullWidth
                                        size="small"
                                        label="Detail Entity"
                                        value={detail.entity || ""}
                                        onChange={(e) => {

                                            const entity = e.target.value;

                                            const fields =
                                                entityMetadata[entity] || [];

                                            const defaultColumns =
                                                fields.map(field => ({
                                                    field: field.name,
                                                    label:
                                                        field.label ||
                                                        field.name
                                                }));

                                            onChange("source", {
                                                ...source,
                                                detail: {
                                                    ...detail,
                                                    entity,
                                                    columns: defaultColumns
                                                }
                                            });

                                        }}
                                        sx={{ mb: 2 }}
                                    >
                                        {availableEntities.map((entity) => (
                                            <MenuItem
                                                key={entity}
                                                value={entity}
                                            >
                                                {entity}
                                            </MenuItem>
                                        ))}
                                    </TextField>


                                    {/* Detail Title */}

                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="Detail Title"
                                        value={detail.title || ""}
                                        onChange={(e) => {

                                            onChange("source", {
                                                ...source,
                                                detail: {
                                                    ...detail,
                                                    title: e.target.value
                                                }
                                            });

                                        }}
                                        sx={{ mb: 2 }}
                                    />


                                    {/* Foreign Key */}

                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="Foreign Key"
                                        placeholder="order_id"
                                        value={detail.foreignKey || ""}
                                        onChange={(e) => {

                                            onChange("source", {
                                                ...source,
                                                detail: {
                                                    ...detail,
                                                    foreignKey: e.target.value
                                                }
                                            });

                                        }}
                                        sx={{ mb: 2 }}
                                    />


                                    {/* Parent Key */}

                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="Parent Key"
                                        placeholder="id"
                                        value={detail.parentKey || ""}
                                        onChange={(e) => {

                                            onChange("source", {
                                                ...source,
                                                detail: {
                                                    ...detail,
                                                    parentKey: e.target.value
                                                }
                                            });

                                        }}
                                        sx={{ mb: 2 }}
                                    />


                                    {/* Detail Columns */}

                                    {detail.entity && (
                                        <>
                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                                sx={{ mb: 1, mt: 1 }}
                                            >
                                                Detail Columns
                                            </Typography>

                                            {detailFields.map((field) => {

                                                const column =
                                                    (detail.columns || []).find(
                                                        item =>
                                                            typeof item === "string"
                                                                ? item === field.name
                                                                : item.field === field.name
                                                    );

                                                const checked = Boolean(column);

                                                return (
                                                    <Box
                                                        key={field.name}
                                                        sx={{
                                                            display: "flex",
                                                            alignItems: "center",
                                                            mb: 0.5
                                                        }}
                                                    >
                                                        <Checkbox
                                                            size="small"
                                                            checked={checked}
                                                            onChange={(e) => {

                                                                const currentColumns =
                                                                    detail.columns || [];

                                                                let newColumns;

                                                                if (e.target.checked) {

                                                                    newColumns = [
                                                                        ...currentColumns,
                                                                        {
                                                                            field: field.name,
                                                                            label:
                                                                                field.label ||
                                                                                field.name
                                                                        }
                                                                    ];

                                                                } else {

                                                                    newColumns =
                                                                        currentColumns.filter(
                                                                            item =>
                                                                                typeof item === "string"
                                                                                    ? item !== field.name
                                                                                    : item.field !== field.name
                                                                        );
                                                                }

                                                                onChange("source", {
                                                                    ...source,
                                                                    detail: {
                                                                        ...detail,
                                                                        columns: newColumns
                                                                    }
                                                                });

                                                            }}
                                                        />

                                                        <Typography variant="body2">
                                                            {field.label || field.name}
                                                        </Typography>

                                                    </Box>
                                                );
                                            })}
                                        </>
                                    )}

                                </Box>
                            )}

                                {/* Page Size */}

                                <TextField
                                    select
                                    fullWidth
                                    label="Page Size"
                                    value={source.pageSize || 10}
                                    onChange={(e) =>
                                        updateSource(
                                            "pageSize",
                                            Number(e.target.value)
                                        )
                                    }
                                    sx={{ mt: 2, mb: 2 }}
                                >
                                    <MenuItem value={5}>
                                        5
                                    </MenuItem>

                                    <MenuItem value={10}>
                                        10
                                    </MenuItem>

                                    <MenuItem value={25}>
                                        25
                                    </MenuItem>

                                    <MenuItem value={50}>
                                        50
                                    </MenuItem>
                                </TextField>


                                {/* Checkbox Selection */}

                                <Box
                                    sx={{
                                        display: "flex",
                                        alignItems: "center"
                                    }}
                                >
                                    <Checkbox
                                        checked={source.checkboxSelection || false}
                                        onChange={(e) =>
                                            updateSource(
                                                "checkboxSelection",
                                                e.target.checked
                                            )
                                        }
                                    />

                                    <Typography>
                                        Checkbox Selection
                                    </Typography>
                                </Box>

                            </>
                        )}




                        {widget.type === "textfield" && (
                            <>
                                <Typography
                                    variant="subtitle1"
                                    sx={{
                                        mt: 3,
                                        mb: 1
                                    }}
                                >
                                    Text Field Properties
                                </Typography>

                                {/* Form Entity */}
                                <TextField
                                    select
                                    label="Form Entity"
                                    value={
                                        widget.props?.formEntity || ""
                                    }
                                    fullWidth
                                    size="small"
                                    onChange={(e) => {
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            formEntity: e.target.value,
                                            field: ""
                                        });
                                    }}
                                    sx={{ mb: 2 }}
                                >
                                    <MenuItem value="">
                                        <em>Select entity</em>
                                    </MenuItem>

                                    {availableEntities.map((entity) => (
                                        <MenuItem
                                            key={entity}
                                            value={entity}
                                        >
                                            {entity}
                                        </MenuItem>
                                    ))}
                                </TextField>

                                {/* Label */}
                                <TextField
                                    fullWidth
                                    label="Label"
                                    value={
                                        widget.props?.label || ""
                                    }
                                    onChange={(e) =>
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            label: e.target.value
                                        })
                                    }
                                    sx={{ mb: 2 }}
                                />

                                {/* Field */}
                                <TextField
                                    select
                                    label="Field"
                                    value={
                                        widget.props?.field || ""
                                    }
                                    fullWidth
                                    size="small"
                                    onChange={(e) =>
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            field: e.target.value
                                        })
                                    }
                                    sx={{ mb: 2 }}
                                >
                                    {availableEntityFields.map((field) => (
                                        <MenuItem
                                            key={field.name}
                                            value={field.name}
                                        >
                                            {field.label || field.name}
                                        </MenuItem>
                                    ))}
                                </TextField>

            <TextField
                            fullWidth
                            label="Placeholder"
                            value={
                                widget.props?.placeholder || ""
                            }
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    placeholder: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        />


                        <TextField
                            fullWidth
                            label="Default Value"
                            value={
                                widget.props?.defaultValue || ""
                            }
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    defaultValue: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        />


                        <TextField
                            select
                            fullWidth
                            label="Variant"
                            value={
                                widget.props?.variant ||
                                "outlined"
                            }
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    variant: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        >
                            <MenuItem value="outlined">
                                Outlined
                            </MenuItem>

                            <MenuItem value="filled">
                                Filled
                            </MenuItem>

                            <MenuItem value="standard">
                                Standard
                            </MenuItem>
                        </TextField>




                        <TextField
                            select
                            fullWidth
                            label="Input Type"
                            value={widget.props?.type || "text"}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    type: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        >
                            <MenuItem value="text">Text</MenuItem>
                            <MenuItem value="email">Email</MenuItem>
                            <MenuItem value="password">Password</MenuItem>
                        </TextField>





                        <Box
                            sx={{
                                display: "flex",
                                alignItems: "center",
                                mb: 1
                            }}
                        >
                            <Checkbox
                                checked={
                                    widget.props?.required ||
                                    false
                                }
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        required:
                                            e.target.checked
                                    })
                                }
                            />

                            <Typography>
                                Required
                            </Typography>
                        </Box>



                        <Box
                            sx={{
                                display: "flex",
                                alignItems: "center",
                                mb: 1
                            }}
                        >
                            <Checkbox
                                checked={widget.props?.numeric || false}
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        numeric: e.target.checked
                                    })
                                }
                            />

                            <Typography>
                                Numeric
                            </Typography>
                        </Box>




                        <Box
                            sx={{
                                display: "flex",
                                alignItems: "center",
                                mb: 1
                            }}
                        >
                            <Checkbox
                                checked={
                                    widget.props?.readOnly ||
                                    false
                                }
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        readOnly:
                                            e.target.checked
                                    })
                                }
                            />

                            <Typography>
                                Read Only
                            </Typography>
                        </Box>





                        <Box
                            sx={{
                                display: "flex",
                                alignItems: "center",
                                mb: 1
                            }}
                        >
                            <Checkbox
                                checked={
                                    widget.props?.multiline ||
                                    false
                                }
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        multiline:
                                            e.target.checked
                                    })
                                }
                            />

                            <Typography>
                                Multiline
                            </Typography>
                        </Box>


                        {widget.props?.multiline && (
                            <TextField
                                select
                                fullWidth
                                label="Rows"
                                value={
                                    widget.props?.rows || 3
                                }
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        rows: Number(
                                            e.target.value
                                        )
                                    })
                                }
                                sx={{ mb: 2 }}
                            >
                                <MenuItem value={2}>
                                    2
                                </MenuItem>

                                <MenuItem value={3}>
                                    3
                                </MenuItem>

                                <MenuItem value={4}>
                                    4
                                </MenuItem>

                                <MenuItem value={5}>
                                    5
                                </MenuItem>
                            </TextField>
                        )}
                    </>
                )}

















                {widget.type === "switch" && (
                    <>
                        <Typography
                            variant="subtitle1"
                            sx={{ mt: 3, mb: 1 }}
                        >
                            Switch Properties
                        </Typography>

                        {/* Label */}
                        <TextField
                            fullWidth
                            label="Label"
                            size="small"
                            value={widget.props?.label || ""}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    label: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        />

                        {/* Initial Checked State */}
                        <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                            <Checkbox
                                checked={widget.props?.checked || false}
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        checked: e.target.checked
                                    })
                                }
                            />
                            <Typography>Initially Checked</Typography>
                        </Box>

                        {/* Disabled */}
                        <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                            <Checkbox
                                checked={widget.props?.disabled || false}
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        disabled: e.target.checked
                                    })
                                }
                            />
                            <Typography>Disabled</Typography>
                        </Box>

                        {/* Color */}
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Color"
                            value={widget.props?.color || "primary"}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    color: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        >
                            {["primary", "secondary", "success", "error", "info", "warning"].map(
                                color => (
                                    <MenuItem key={color} value={color}>
                                        {color}
                                    </MenuItem>
                                )
                            )}
                        </TextField>

                        {/* Size */}
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Size"
                            value={widget.props?.size || "medium"}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    size: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        >
                            <MenuItem value="small">Small</MenuItem>
                            <MenuItem value="medium">Medium</MenuItem>
                        </TextField>

                        {/* On Change Action */}
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="On Change Action"
                            value={widget.events?.onChange || ""}
                            onChange={(e) =>
                                onChange("events", {
                                    ...(widget.events || {}),
                                    onChange: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        >
                            <MenuItem value="">
                                <em>None</em>
                            </MenuItem>

                            {availableActions.map(action => (
                                <MenuItem
                                    key={action.name}
                                    value={action.name}
                                >
                                    {action.label}
                                </MenuItem>
                            ))}
                        </TextField>

                    </>
                )}













                {widget.type === "modal" && (
                    <>
                        <Typography
                            variant="subtitle1"
                            sx={{ mt: 3, mb: 1 }}
                        >
                            Modal Properties
                        </Typography>

                        {/* Title */}
                        <TextField
                            fullWidth
                            size="small"
                            label="Title"
                            value={widget.props?.title || ""}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    title: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        />

                        {/* Trigger Text */}
                        <TextField
                            fullWidth
                            size="small"
                            label="Trigger Button Text"
                            value={widget.props?.triggerText || ""}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    triggerText: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        />

                        {/* Content */}
                        <TextField
                            fullWidth
                            multiline
                            rows={3}
                            size="small"
                            label="Content"
                            value={widget.props?.content || ""}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    content: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        />

                        {/* Max Width */}
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Maximum Width"
                            value={widget.props?.maxWidth || "sm"}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    maxWidth: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        >
                            {["xs", "sm", "md", "lg", "xl"].map(size => (
                                <MenuItem key={size} value={size}>
                                    {size.toUpperCase()}
                                </MenuItem>
                            ))}
                        </TextField>

                        {/* Close Button */}
                        <Box sx={{ display: "flex", alignItems: "center" }}>
                            <Checkbox
                                checked={widget.props?.showCloseButton !== false}
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        showCloseButton: e.target.checked
                                    })
                                }
                            />
                            <Typography>Show Close Button</Typography>
                        </Box>

                        {/* Backdrop Click */}
                        <Box sx={{ display: "flex", alignItems: "center" }}>
                            <Checkbox
                                checked={widget.props?.closeOnBackdropClick !== false}
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        closeOnBackdropClick: e.target.checked
                                    })
                                }
                            />
                            <Typography>Close On Backdrop Click</Typography>
                        </Box>

                        {/* Open Event */}
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="On Open Action"
                            value={widget.events?.onOpen || ""}
                            onChange={(e) =>
                                onChange("events", {
                                    ...(widget.events || {}),
                                    onOpen: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        >
                            <MenuItem value="">None</MenuItem>

                            {availableActions.map(action => (
                                <MenuItem key={action.name} value={action.name}>
                                    {action.label}
                                </MenuItem>
                            ))}
                        </TextField>

                        {/* Close Event */}
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="On Close Action"
                            value={widget.events?.onClose || ""}
                            onChange={(e) =>
                                onChange("events", {
                                    ...(widget.events || {}),
                                    onClose: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        >
                            <MenuItem value="">None</MenuItem>

                            {availableActions.map(action => (
                                <MenuItem key={action.name} value={action.name}>
                                    {action.label}
                                </MenuItem>
                            ))}
                        </TextField>

                        {/* Dialog Actions */}
                        <Typography
                            variant="subtitle1"
                            sx={{ mt: 2, mb: 1 }}
                        >
                            Dialog Action Buttons
                        </Typography>

                        {(widget.props?.actions || []).map((action, index) => (
                            <Box
                                key={index}
                                sx={{
                                    border: "1px solid #ddd",
                                    borderRadius: 1,
                                    p: 1.5,
                                    mb: 2
                                }}
                            >
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Button Label"
                                    value={action.label || ""}
                                    onChange={(e) => {
                                        const actions = [...(widget.props?.actions || [])];

                                        actions[index] = {
                                            ...action,
                                            label: e.target.value
                                        };

                                        onChange("props", {
                                            ...(widget.props || {}),
                                            actions
                                        });
                                    }}
                                    sx={{ mb: 2 }}
                                />

                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Action"
                                    value={action.event || ""}
                                    onChange={(e) => {
                                        const actions = [...(widget.props?.actions || [])];

                                        actions[index] = {
                                            ...action,
                                            event: e.target.value
                                        };

                                        onChange("props", {
                                            ...(widget.props || {}),
                                            actions
                                        });
                                    }}
                                    sx={{ mb: 2 }}
                                >
                                    <MenuItem value="">None</MenuItem>

                                    {availableActions.map(item => (
                                        <MenuItem key={item.name} value={item.name}>
                                            {item.label}
                                        </MenuItem>
                                    ))}
                                </TextField>

                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Variant"
                                    value={action.variant || "text"}
                                    onChange={(e) => {
                                        const actions = [...(widget.props?.actions || [])];

                                        actions[index] = {
                                            ...action,
                                            variant: e.target.value
                                        };

                                        onChange("props", {
                                            ...(widget.props || {}),
                                            actions
                                        });
                                    }}
                                    sx={{ mb: 2 }}
                                >
                                    <MenuItem value="text">Text</MenuItem>
                                    <MenuItem value="outlined">Outlined</MenuItem>
                                    <MenuItem value="contained">Contained</MenuItem>
                                </TextField>

                                <Box sx={{ display: "flex", alignItems: "center" }}>
                                    <Checkbox
                                        checked={action.closeOnClick !== false}
                                        onChange={(e) => {
                                            const actions = [...(widget.props?.actions || [])];

                                            actions[index] = {
                                                ...action,
                                                closeOnClick: e.target.checked
                                            };

                                            onChange("props", {
                                                ...(widget.props || {}),
                                                actions
                                            });
                                        }}
                                    />
                                    <Typography variant="body2">
                                        Close Modal On Click
                                    </Typography>
                                </Box>

                                <Button
                                    fullWidth
                                    color="error"
                                    variant="outlined"
                                    onClick={() => {
                                        const actions = [...(widget.props?.actions || [])];

                                        actions.splice(index, 1);

                                        onChange("props", {
                                            ...(widget.props || {}),
                                            actions
                                        });
                                    }}
                                >
                                    Remove Button
                                </Button>
                            </Box>
                        ))}

                        <Button
                            fullWidth
                            variant="outlined"
                            onClick={() => {
                                const actions = [...(widget.props?.actions || [])];

                                actions.push({
                                    label: "New Button",
                                    event: "",
                                    variant: "text",
                                    color: "primary",
                                    closeOnClick: true
                                });

                                onChange("props", {
                                    ...(widget.props || {}),
                                    actions
                                });
                            }}
                        >
                            + Add Action Button
                        </Button>
                    </>
                )}









{/* -------------------------------- */}
{/* MODAL CHILD WIDGETS */}
{/* -------------------------------- */}

{widget.type === "modal" && (

    <>

        <Typography
            variant="subtitle1"
            sx={{ mt: 3, mb: 1 }}
        >
            Modal Child Widgets
        </Typography>

        <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 1 }}
        >
            Manage widgets inside this Modal.
            Select a widget in the canvas to edit its properties.
        </Typography>

        {(widget.children || []).map((child, index) => (

            <Box
                key={child.id || index}
                sx={{
                    mb: 2,
                    p: 1.5,
                    border: "1px solid #ddd",
                    borderRadius: 1
                }}
            >

                <Typography
                    variant="body2"
                    fontWeight="bold"
                >
                    {child.type || "Widget"} - {index + 1}
                </Typography>

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    ID: {child.id}
                </Typography>

                <Button
                    size="small"
                    variant="contained"
                    fullWidth
                    sx={{ mt: 1, mb: 1 }}
                    onClick={() => {
                        onSelectWidget?.(child, widget.id);
                    }}
                >
                    Edit This Widget
                </Button>






                {/* Grid Width */}

                <TextField
                    select
                    fullWidth
                    size="small"
                    label="Width"
                    value={child.layout?.xs ?? 12}
                    onChange={(e) => {

                        const children = structuredClone(
                            widget.children || []
                        );

                        children[index].layout = {
                            ...(children[index].layout || {}),
                            xs: Number(e.target.value)
                        };

                        onChange("children", children);

                    }}
                    sx={{ mt: 1, mb: 1 }}
                >
                    {[12, 6, 4, 3, 8, 9].map(size => (
                        <MenuItem
                            key={size}
                            value={size}
                        >
                            {size} Columns
                        </MenuItem>
                    ))}
                </TextField>

                {/* Reorder and Delete */}

                <Box
                    sx={{
                        display: "flex",
                        gap: 1
                    }}
                >

                    <Button
                        size="small"
                        variant="outlined"
                        disabled={index === 0}
                        onClick={() => {

                            const children = structuredClone(
                                widget.children || []
                            );

                            [
                                children[index - 1],
                                children[index]
                            ] = [
                                children[index],
                                children[index - 1]
                            ];

                            onChange("children", children);

                        }}
                    >
                        ↑
                    </Button>

                    <Button
                        size="small"
                        variant="outlined"
                        disabled={
                            index === (widget.children || []).length - 1
                        }
                        onClick={() => {

                            const children = structuredClone(
                                widget.children || []
                            );

                            [
                                children[index],
                                children[index + 1]
                            ] = [
                                children[index + 1],
                                children[index]
                            ];

                            onChange("children", children);

                        }}
                    >
                        ↓
                    </Button>

                    <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        onClick={() => {

                            const children = (
                                widget.children || []
                            ).filter((_, i) => i !== index);

                            onChange("children", children);

                        }}
                    >
                        Delete
                    </Button>

                </Box>

            </Box>

        ))}

        <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mt: 1 }}
        >
            Add widgets using the Component Palette.
            Select this Modal as the parent container first.
        </Typography>

    </>

)}






















                        {widget.type === "select" && (
                            <>
                                <Typography
                                    variant="subtitle1"
                                    sx={{
                                        mt: 3,
                                        mb: 1
                                    }}
                                >
                                    Select Properties
                                </Typography>

                                {/* Label */}
                                <TextField
                                    fullWidth
                                    label="Label"
                                    value={widget.props?.label || ""}
                                    onChange={(e) =>
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            label: e.target.value
                                        })
                                    }
                                    sx={{ mb: 2 }}
                                />



                            <TextField
                                select
                                label="Form Entity"
                                value={widget.props?.formEntity || ""}
                                fullWidth
                                size="small"
                                onChange={(e) => {
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        formEntity: e.target.value,
                                        field: ""
                                    });
                                }}
                                sx={{ mb: 2 }}
                            >
                                <MenuItem value="">
                                    <em>Select entity</em>
                                </MenuItem>

                                {availableEntities.map((entity) => (
                                    <MenuItem
                                        key={entity}
                                        value={entity}
                                    >
                                        {entity}
                                    </MenuItem>
                                ))}
                            </TextField>





                                {/* Field */}
                                <TextField
                                    select
                                    label="Field"
                                    value={widget.props?.field || ""}
                                    fullWidth
                                    size="small"
                                    onChange={(e) =>
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            field: e.target.value
                                        })
                                    }
                                    sx={{ mb: 2 }}
                                >
                                    {availableEntityFields.map((field) => (
                                        <MenuItem
                                            key={field.name}
                                            value={field.name}
                                        >
                                            {field.label || field.name}
                                        </MenuItem>
                                    ))}
                                </TextField>

                                {/* Entity */}
                                <TextField select 
                                label="Entity" 
                                value={widget.props?.source?.entity || ""} 
                                fullWidth 
                                size="small" 
                                onChange={(e) => { 
                                    const entity = e.target.value; onChange("props", { ...(widget.props || {}), source: entity ? { ...(widget.props?.source || {}), entity, valueField: "", labelField: "" } : undefined }); }} 
                                    sx={{ mb: 2 }} > {/* No entity / static options */} 
                                    <MenuItem value=""> 
                                        <em>None — use static options</em> 
                                    </MenuItem>
                                    
                                    {availableEntities.map((entity) => (
                                        <MenuItem
                                            key={entity}
                                            value={entity}
                                        >
                                            {entity}
                                        </MenuItem>
                                    ))}
                                </TextField>

                                {/* Value Field + Label Field */}
                                {widget.props?.source?.entity && (
                                    <>
                                        <TextField
                                            select
                                            label="Value Field"
                                            value={
                                                widget.props?.source?.valueField || ""
                                            }
                                            fullWidth
                                            size="small"
                                            onChange={(e) =>
                                                onChange("props", {
                                                    ...(widget.props || {}),
                                                    source: {
                                                        ...(widget.props?.source || {}),
                                                        valueField:
                                                            e.target.value
                                                    }
                                                })
                                            }
                                            sx={{ mb: 2 }}
                                        >
                                            {(
                                                entityMetadata[
                                                    widget.props.source.entity
                                                ] || []
                                            ).map((field) => (
                                                <MenuItem
                                                    key={field.name}
                                                    value={field.name}
                                                >
                                                    {field.label || field.name}
                                                </MenuItem>
                                            ))}
                                        </TextField>

                                        <TextField
                                            select
                                            label="Label Field"
                                            value={
                                                widget.props?.source?.labelField || ""
                                            }
                                            fullWidth
                                            size="small"
                                            onChange={(e) =>
                                                onChange("props", {
                                                    ...(widget.props || {}),
                                                    source: {
                                                        ...(widget.props?.source || {}),
                                                        labelField:
                                                            e.target.value
                                                    }
                                                })
                                            }
                                            sx={{ mb: 2 }}
                                        >
                                            {(
                                                entityMetadata[
                                                    widget.props.source.entity
                                                ] || []
                                            ).map((field) => (
                                                <MenuItem
                                                    key={field.name}
                                                    value={field.name}
                                                >
                                                    {field.label || field.name}
                                                </MenuItem>
                                            ))}
                                        </TextField>
                                    </>
                                )}



                                
                                {/* Required */}
                                <Box
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        mb: 1
                                    }}
                                >
                                    <Checkbox
                                        checked={widget.props?.required || false}
                                        onChange={(e) =>
                                            onChange("props", {
                                                ...(widget.props || {}),
                                                required: e.target.checked
                                            })
                                        }
                                    />

                                    <Typography>
                                        Required
                                    </Typography>
                                </Box>



                                {/* Default Value */}
                                <TextField
                                    fullWidth
                                    label="Default Value"
                                    value={
                                        widget.props?.defaultValue || ""
                                    }
                                    onChange={(e) =>
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            defaultValue:
                                                e.target.value
                                        })
                                    }
                                    sx={{ mb: 2 }}
                                />

                                {/* Static Options */}
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{ mb: 1 }}
                                >
                                    Static Options
                                </Typography>

                                {(widget.props?.options || []).map(
                                    (option, index) => {
                                        const optionValue =
                                            typeof option === "string"
                                                ? option
                                                : option.value;

                                        const optionLabel =
                                            typeof option === "string"
                                                ? option
                                                : option.label ||
                                                  option.value;

                                        return (
                                            <Box
                                                key={index}
                                                sx={{
                                                    display: "flex",
                                                    gap: 1,
                                                    mb: 1
                                                }}
                                            >
                                                <TextField
                                                    size="small"
                                                    label="Value"
                                                    value={
                                                        optionValue || ""
                                                    }
                                                    onChange={(e) => {
                                                        const options = [
                                                            ...(widget.props?.options || [])
                                                        ];

                                                        options[index] = {
                                                            value:
                                                                e.target.value,
                                                            label:
                                                                optionLabel
                                                        };

                                                        onChange("props", {
                                                            ...(widget.props || {}),
                                                            options
                                                        });
                                                    }}
                                                    sx={{
                                                        flex: 1
                                                    }}
                                                />

                                                <TextField
                                                    size="small"
                                                    label="Label"
                                                    value={
                                                        optionLabel || ""
                                                    }
                                                    onChange={(e) => {
                                                        const options = [
                                                            ...(widget.props?.options || [])
                                                        ];

                                                        options[index] = {
                                                            value:
                                                                optionValue,
                                                            label:
                                                                e.target.value
                                                        };

                                                        onChange("props", {
                                                            ...(widget.props || {}),
                                                            options
                                                        });
                                                    }}
                                                    sx={{
                                                        flex: 1
                                                    }}
                                                />

                                                <Button
                                                    variant="outlined"
                                                    color="error"
                                                    onClick={() => {
                                                        const options = [
                                                            ...(widget.props?.options || [])
                                                        ];

                                                        options.splice(
                                                            index,
                                                            1
                                                        );

                                                        onChange("props", {
                                                            ...(widget.props || {}),
                                                            options
                                                        });
                                                    }}
                                                >
                                                    ×
                                                </Button>
                                            </Box>
                                        );
                                    }
                                )}

                                <Button
                                    variant="outlined"
                                    fullWidth
                                    sx={{ mt: 1 }}
                                    onClick={() => {
                                        const options = [
                                            ...(widget.props?.options || [])
                                        ];

                                        options.push({
                                            value: "",
                                            label: ""
                                        });

                                        onChange("props", {
                                            ...(widget.props || {}),
                                            options
                                        });
                                    }}
                                >
                                    + Add Option
                                </Button>
                            </>
                        )}











                {widget.type === "multiselect" && (
                        <>
                            <Typography
                                variant="subtitle1"
                                sx={{
                                    mt: 3,
                                    mb: 1
                                }}
                            >
                                Multi Select Properties
                            </Typography>

                            {/* Label */}

                            <TextField
                                fullWidth
                                label="Label"
                                value={
                                    widget.props?.label || ""
                                }
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        label: e.target.value
                                    })
                                }
                                sx={{ mb: 2 }}
                            />

                            {/* Field */}

                            <TextField
                                fullWidth
                                label="Field"
                                value={
                                    widget.props?.field || ""
                                }
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        field: e.target.value
                                    })
                                }
                                sx={{ mb: 2 }}
                            />

                            {/* Entity */}

                            <TextField
                                select
                                label="Entity"
                                value={
                                    widget.props?.source?.entity || ""
                                }
                                fullWidth
                                size="small"
                                onChange={(e) => {

                                    const entity =
                                        e.target.value;

                                    onChange("props", {
                                        ...(widget.props || {}),
                                        source: {
                                            ...(widget.props?.source || {}),
                                            entity,

                                            // Reset fields when
                                            // entity changes
                                            valueField: "",
                                            labelField: ""
                                        }
                                    });

                                }}
                                sx={{ mb: 2 }}
                            >
                                {availableEntities.map((entity) => (
                                    <MenuItem
                                        key={entity}
                                        value={entity}
                                    >
                                        {entity}
                                    </MenuItem>
                                ))}
                            </TextField>

                            {/* Fields for selected entity */}

                            {widget.props?.source?.entity && (
                                            <>
                            {/* Value Field */}

                            <TextField
                                select
                                label="Value Field"
                                value={
                                    widget.props?.source?.valueField || ""
                                }
                                fullWidth
                                size="small"
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        source: {
                                            ...(widget.props?.source || {}),
                                            valueField:
                                                e.target.value
                                        }
                                    })
                                }
                                sx={{ mb: 2 }}
                            >
                                {(
                                    entityMetadata[
                                        widget.props.source.entity
                                    ] || []
                                ).map((field) => (
                                    <MenuItem
                                        key={field.name}
                                        value={field.name}
                                    >
                                        {field.label || field.name}
                                    </MenuItem>
                                ))}
                            </TextField>

                            {/* Label Field */}

                            <TextField
                                select
                                label="Label Field"
                                value={
                                    widget.props?.source?.labelField || ""
                                }
                                fullWidth
                                size="small"
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        source: {
                                            ...(widget.props?.source || {}),
                                            labelField:
                                                e.target.value
                                        }
                                    })
                                }
                                sx={{ mb: 2 }}
                            >
                                {(
                                    entityMetadata[
                                        widget.props.source.entity
                                    ] || []
                                ).map((field) => (
                                    <MenuItem
                                        key={field.name}
                                        value={field.name}
                                    >
                                        {field.label || field.name}
                                    </MenuItem>
                                ))}
                            </TextField>
                        </>
                    )}
                </>
            )}




                {widget.type === "checkbox" && (
                        <>
                            <Typography
                                variant="subtitle1"
                                sx={{
                                    mt: 3,
                                    mb: 1
                                }}
                            >
                                Checkbox Properties
                            </Typography>



                             {/* Form Entity */}
                                <TextField
                                    select
                                    label="Form Entity"
                                    value={
                                        widget.props?.formEntity || ""
                                    }
                                    fullWidth
                                    size="small"
                                    onChange={(e) => {
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            formEntity: e.target.value,
                                            field: ""
                                        });
                                    }}
                                    sx={{ mb: 2 }}
                                >
                                    <MenuItem value="">
                                        <em>Select entity</em>
                                    </MenuItem>

                                    {availableEntities.map((entity) => (
                                        <MenuItem
                                            key={entity}
                                            value={entity}
                                        >
                                            {entity}
                                        </MenuItem>
                                    ))}
                                </TextField>    







                            <TextField
                                select
                                label="Field"
                                value={widget.props?.field || ""}
                                fullWidth
                                size="small"
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        field: e.target.value
                                    })
                                }
                                sx={{ mb: 2 }}
                            >
                                {availableEntityFields.map((field) => (
                                    <MenuItem
                                        key={field.name}
                                        value={field.name}
                                    >
                                        {field.label || field.name}
                                    </MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                fullWidth
                                label="Label"
                                value={
                                    widget.props?.label || ""
                                }
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        label: e.target.value
                                    })
                                }
                                sx={{ mb: 2 }}
                            />


                            <Box
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    mb: 1
                                }}
                            >

                                <Checkbox
                                    checked={
                                        widget.props?.defaultChecked ||
                                        false
                                    }

                                    onChange={(e) =>
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            defaultChecked:
                                                e.target.checked
                                        })
                                    }
                                />

                                <Typography>
                                    Default Checked
                                </Typography>

                            </Box>


                            <Box
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    mb: 1
                                }}
                            >

                                <Checkbox
                                    checked={
                                        widget.props?.required ||
                                        false
                                    }

                                    onChange={(e) =>
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            required:
                                                e.target.checked
                                        })
                                    }
                                />

                                <Typography>
                                    Required
                                </Typography>

                            </Box>

                        </>
                    )}






                    {widget.type === "radio" && (
                        <>
                            <Typography
                                variant="subtitle1"
                                sx={{
                                    mt: 3,
                                    mb: 1
                                }}
                            >
                                Radio Properties
                            </Typography>


                            <TextField
                                fullWidth
                                label="Label"
                                value={
                                    widget.props?.label || ""
                                }
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        label: e.target.value
                                    })
                                }
                                sx={{ mb: 2 }}
                            />


                            <TextField
                                select
                                fullWidth
                                label="Orientation"
                                value={
                                    widget.props?.orientation ||
                                    "column"
                                }
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        orientation:
                                            e.target.value
                                    })
                                }
                                sx={{ mb: 2 }}
                            >
                                <MenuItem value="column">
                                    Vertical
                                </MenuItem>

                                <MenuItem value="row">
                                    Horizontal
                                </MenuItem>
                            </TextField>


                            <TextField
                                fullWidth
                                label="Default Value"
                                value={
                                    widget.props?.defaultValue || ""
                                }
                                onChange={(e) =>
                                    onChange("props", {
                                        ...(widget.props || {}),
                                        defaultValue:
                                            e.target.value
                                    })
                                }
                                sx={{ mb: 2 }}
                            />


                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mb: 1 }}
                            >
                                Options
                            </Typography>


                            {(widget.props?.options || []).map(
                                (option, index) => {

                                    const optionValue =
                                        typeof option === "string"
                                            ? option
                                            : option.value;

                                    const optionLabel =
                                        typeof option === "string"
                                            ? option
                                            : option.label ||
                                              option.value;

                                    return (
                                        <Box
                                            key={index}
                                            sx={{
                                                display: "flex",
                                                gap: 1,
                                                mb: 1
                                            }}
                                        >

                                            <TextField
                                                size="small"
                                                label="Value"
                                                value={
                                                    optionValue || ""
                                                }
                                                onChange={(e) => {

                                                    const options = [
                                                        ...(widget.props?.options || [])
                                                    ];

                                                    options[index] = {
                                                        value:
                                                            e.target.value,
                                                        label:
                                                            optionLabel
                                                    };

                                                    onChange("props", {
                                                        ...(widget.props || {}),
                                                        options
                                                    });

                                                }}
                                                sx={{
                                                    flex: 1
                                                }}
                                            />


                                            <TextField
                                                size="small"
                                                label="Label"
                                                value={
                                                    optionLabel || ""
                                                }
                                                onChange={(e) => {

                                                    const options = [
                                                        ...(widget.props?.options || [])
                                                    ];

                                                    options[index] = {
                                                        value:
                                                            optionValue,
                                                        label:
                                                            e.target.value
                                                    };

                                                    onChange("props", {
                                                        ...(widget.props || {}),
                                                        options
                                                    });

                                                }}
                                                sx={{
                                                    flex: 1
                                                }}
                                            />


                                            <Button
                                                variant="outlined"
                                                color="error"
                                                onClick={() => {

                                                    const options = [
                                                        ...(widget.props?.options || [])
                                                    ];

                                                    options.splice(
                                                        index,
                                                        1
                                                    );

                                                    onChange("props", {
                                                        ...(widget.props || {}),
                                                        options
                                                    });

                                                }}
                                            >
                                                ×
                                            </Button>

                                        </Box>
                                    );

                                }
                            )}


                            <Button
                                variant="outlined"
                                fullWidth
                                sx={{ mt: 1 }}
                                onClick={() => {

                                    const options = [
                                        ...(widget.props?.options || [])
                                    ];

                                    options.push({
                                        value: "",
                                        label: ""
                                    });

                                    onChange("props", {
                                        ...(widget.props || {}),
                                        options
                                    });

                                }}
                            >
                                + Add Option
                            </Button>

                        </>
                    )}












            {widget.type === "detail" && (
                <>
                    <Typography
                        variant="subtitle1"
                        sx={{
                            mt: 3,
                            mb: 1
                        }}
                    >
                        Detail Properties
                    </Typography>

                    {/* Entity */}

                    <TextField
                        select
                        fullWidth
                        label="Entity"
                        value={source.entity || ""}
                        onChange={(e) => {

                            const entity = e.target.value;

                            const fields =
                                entityMetadata[entity] || [];

                            const defaultFields =
                                fields
                                    .slice(0, 4)
                                    .map(field => ({
                                        field: field.name,
                                        label:
                                            field.label ||
                                            field.name
                                    }));

                            onChange("source", {
                                ...source,
                                entity,
                                binding: "selectedRecord"
                            });

                            onChange(
                                "fields",
                                defaultFields
                            );

                        }}
                        sx={{ mb: 2 }}
                    >
                        {availableEntities.map((entity) => (
                            <MenuItem
                                key={entity}
                                value={entity}
                            >
                                {entity}
                            </MenuItem>
                        ))}
                    </TextField>


                    {/* Fields */}

                    <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 1 }}
                    >
                        Fields
                    </Typography>

                    {(entityMetadata[source.entity] || []).map(
                        (field) => {

                            const selectedFields =
                                widget.fields || [];

                            const checked =
                                selectedFields.some(
                                    item =>
                                        typeof item === "string"
                                            ? item === field.name
                                            : item.field === field.name
                                );

                            return (
                                <Box
                                    key={field.name}
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        mb: 1
                                    }}
                                >

                                    <Checkbox
                                        checked={checked}
                                        onChange={(e) => {

                                            let newFields;

                                            if (e.target.checked) {

                                                newFields = [
                                                    ...selectedFields,
                                                    {
                                                        field:
                                                            field.name,
                                                        label:
                                                            field.label ||
                                                            field.name
                                                    }
                                                ];

                                            } else {

                                                newFields =
                                                    selectedFields.filter(
                                                        item =>
                                                            typeof item === "string"
                                                                ? item !== field.name
                                                                : item.field !== field.name
                                                    );
                                            }

                                            onChange(
                                                "fields",
                                                newFields
                                            );

                                        }}
                                    />

                                    <Typography>
                                        {field.label}
                                    </Typography>

                                </Box>
                            );
                        }
                    )}
                </>
            )}






        
                {widget.type === "images" && (
                    <>
                        <Typography
                            variant="subtitle1"
                            sx={{ mt: 3, mb: 1 }}
                        >
                            Multiple Images Properties
                        </Typography>

                        {/* Label */}
                        <TextField
                            fullWidth
                            label="Label"
                            value={widget.props?.label || ""}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    label: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        />

                        {/* Form Entity */}
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Form Entity"
                            value={widget.props?.formEntity || ""}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    formEntity: e.target.value,
                                    field: ""
                                })
                            }
                            sx={{ mb: 2 }}
                        >
                            <MenuItem value="">
                                <em>Select entity</em>
                            </MenuItem>

                            {availableEntities.map((entity) => (
                                <MenuItem
                                    key={entity}
                                    value={entity}
                                >
                                    {entity}
                                </MenuItem>
                            ))}
                        </TextField>

                        {/* Field */}
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Field"
                            value={widget.props?.field || ""}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    field: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        >
                            {(entityMetadata[
                                widget.props?.formEntity || ""
                            ] || []).map((field) => (
                                <MenuItem
                                    key={field.name}
                                    value={field.name}
                                >
                                    {field.label || field.name}
                                </MenuItem>
                            ))}
                        </TextField>

                        {/* Maximum Images */}
                        <TextField
                            fullWidth
                            type="number"
                            label="Maximum Images"
                            value={widget.props?.maxImages ?? 10}
                            inputProps={{ min: 1, max: 10 }}
                            onChange={(e) =>
                                onChange("props", {
                                    ...(widget.props || {}),
                                    maxImages: Math.max(
                                        1,
                                        Math.min(
                                            10,
                                            Number(e.target.value) || 1
                                        )
                                    )
                                })
                            }
                            helperText="Choose between 1 and 10 images."
                            sx={{ mb: 2 }}
                        />
                    </>
                )}












            {widget.type === "productCard" && (
                <>
                    <Typography
                        variant="subtitle1"
                        sx={{ mt: 3, mb: 1 }}
                    >
                        Product Card Properties
                    </Typography>

                    {/* Entity */}
                    <TextField
                        select
                        fullWidth
                        size="small"
                        label="Data Entity"
                        value={widgetProps.entity || ""}
                        onChange={e =>
                            onChange("props", {
                                ...widgetProps,
                                entity: e.target.value
                            })
                        }
                        sx={{ mb: 2 }}
                    >
                        <MenuItem value="">
                            <em>Select entity</em>
                        </MenuItem>

                        {availableEntities.map(entity => (
                            <MenuItem key={entity} value={entity}>
                                {entity}
                            </MenuItem>
                        ))}
                    </TextField>

                    {/* Field mappings */}
                    {[
                        {
                            key: "titleField",
                            label: "Product Name Field"
                        },
                        {
                            key: "descriptionField",
                            label: "Description Field"
                        },
                        {
                            key: "priceField",
                            label: "Price Field"
                        },
                        {
                            key: "imageField",
                            label: "Images Field"
                        },
                        {
                            key: "skuField",
                            label: "SKU Field"
                        },
                        {
                            key: "stockField",
                            label: "Stock Quantity Field"
                        }
                    ].map(item => (
                        <TextField
                            key={item.key}
                            select
                            fullWidth
                            size="small"
                            label={item.label}
                            value={widgetProps[item.key] || ""}
                            onChange={e =>
                                onChange("props", {
                                    ...widgetProps,
                                    [item.key]: e.target.value
                                })
                            }
                            sx={{ mb: 2 }}
                        >
                            <MenuItem value="">
                                <em>Not configured</em>
                            </MenuItem>

                            {(
                                entityMetadata[widgetProps.entity] || []
                            ).map(field => (
                                <MenuItem
                                    key={field.name}
                                    value={field.name}
                                >
                                    {field.label || field.name}
                                </MenuItem>
                            ))}
                        </TextField>
                    ))}

                    {/* Number of columns */}
                    <TextField
                        select
                        fullWidth
                        size="small"
                        label="Cards per Row"
                        value={String(widgetProps.columns ?? 3)}
                        onChange={e =>
                            onChange("props", {
                                ...widgetProps,
                                columns: Number(e.target.value)
                            })
                        }
                        sx={{ mb: 2 }}
                    >
                        {[1, 2, 3, 4].map(count => (
                            <MenuItem key={count} value={String(count)}>
                                {count}
                            </MenuItem>
                        ))}
                    </TextField>

                    {/* Display options */}
                    {[
                        {
                            key: "showSku",
                            label: "Show SKU",
                            defaultValue: true
                        },
                        {
                            key: "showPrice",
                            label: "Show Price",
                            defaultValue: true
                        },
                        {
                            key: "showStock",
                            label: "Show Stock",
                            defaultValue: true
                        }
                    ].map(option => (
                        <FormControlLabel
                            key={option.key}
                            sx={{ display: "flex", mb: 1 }}
                            control={
                                <Checkbox
                                    checked={
                                        widgetProps[option.key] ??
                                        option.defaultValue
                                    }
                                    onChange={e =>
                                        onChange("props", {
                                            ...widgetProps,
                                            [option.key]: e.target.checked
                                        })
                                    }
                                />
                            }
                            label={option.label}
                        />
                    ))}
                </>
            )}










                                
                    {widget.type === "payment" && (
                        <>
                            <Typography
                                variant="subtitle1"
                                sx={{ mt: 3, mb: 1 }}
                            >
                                Payment Widget Properties
                            </Typography>

                            {/* Payment mode */}
                            <TextField
                                select
                                fullWidth
                                size="small"
                                label="Payment Mode"
                                value={widgetProps.mode || "inventory"}
                                onChange={e =>
                                    onChange("props", {
                                        ...widgetProps,
                                        mode: e.target.value
                                    })
                                }
                                sx={{ mb: 2 }}
                            >
                                <MenuItem value="inventory">
                                    Inventory Product
                                </MenuItem>
                                <MenuItem value="custom">
                                    Custom Amount
                                </MenuItem>
                            </TextField>

                            {/* Button label */}
                            <TextField
                                fullWidth
                                size="small"
                                label="Button Label"
                                value={widgetProps.label || "Buy Now"}
                                onChange={e =>
                                    onChange("props", {
                                        ...widgetProps,
                                        label: e.target.value
                                    })
                                }
                                sx={{ mb: 2 }}
                            />

                            {/* Inventory-specific settings */}
                            {widgetProps.mode !== "custom" && (
                                <>
                                    <TextField
                                        select
                                        fullWidth
                                        size="small"
                                        label="Data Entity"
                                        value={widgetProps.entity || "inventory"}
                                        onChange={e =>
                                            onChange("props", {
                                                ...widgetProps,
                                                entity: e.target.value,
                                                productField: "",
                                                priceField: ""
                                            })
                                        }
                                        sx={{ mb: 2 }}
                                    >
                                        {availableEntities.map(entity => (
                                            <MenuItem key={entity} value={entity}>
                                                {entity}
                                            </MenuItem>
                                        ))}
                                    </TextField>

                                    {[
                                        {
                                            key: "productField",
                                            label: "Product Name Field"
                                        },
                                        {
                                            key: "priceField",
                                            label: "Price Field"
                                        }
                                    ].map(item => (
                                        <TextField
                                            key={item.key}
                                            select
                                            fullWidth
                                            size="small"
                                            label={item.label}
                                            value={widgetProps[item.key] || ""}
                                            onChange={e =>
                                                onChange("props", {
                                                    ...widgetProps,
                                                    [item.key]: e.target.value
                                                })
                                            }
                                            sx={{ mb: 2 }}
                                        >
                                            <MenuItem value="">
                                                <em>Select field</em>
                                            </MenuItem>

                                            {(
                                                entityMetadata[
                                                    widgetProps.entity || "inventory"
                                                ] || []
                                            ).map(field => (
                                                <MenuItem
                                                    key={field.name}
                                                    value={field.name}
                                                >
                                                    {field.label || field.name}
                                                </MenuItem>
                                            ))}
                                        </TextField>
                                    ))}

                                    <FormControlLabel
                                        sx={{ display: "flex", mb: 1 }}
                                        control={
                                            <Checkbox
                                                checked={
                                                    widgetProps.quantityEnabled ?? true
                                                }
                                                onChange={e =>
                                                    onChange("props", {
                                                        ...widgetProps,
                                                        quantityEnabled: e.target.checked
                                                    })
                                                }
                                            />
                                        }
                                        label="Allow Quantity Selection"
                                    />
                                </>
                            )}

                            {/* Custom amount settings */}
                            {widgetProps.mode === "custom" && (
                                <>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="Payment Description"
                                        value={widgetProps.description || ""}
                                        onChange={e =>
                                            onChange("props", {
                                                ...widgetProps,
                                                description: e.target.value
                                            })
                                        }
                                        sx={{ mb: 2 }}
                                    />

                                    <TextField
                                        fullWidth
                                        size="small"
                                        type="number"
                                        label="Default Amount"
                                        value={widgetProps.amount ?? 500}
                                        onChange={e =>
                                            onChange("props", {
                                                ...widgetProps,
                                                amount: e.target.value
                                            })
                                        }
                                        inputProps={{ min: 0, step: "0.01" }}
                                        sx={{ mb: 2 }}
                                    />

                                    <FormControlLabel
                                        sx={{ display: "flex", mb: 1 }}
                                        control={
                                            <Checkbox
                                                checked={
                                                    widgetProps.allowAmountEdit ?? true
                                                }
                                                onChange={e =>
                                                    onChange("props", {
                                                        ...widgetProps,
                                                        allowAmountEdit: e.target.checked
                                                    })
                                                }
                                            />
                                        }
                                        label="Allow Customer to Edit Amount"
                                    />
                                </>
                            )}

                            {/* Currency */}
                            <TextField
                                fullWidth
                                size="small"
                                label="Currency"
                                value={widgetProps.currency || "INR"}
                                onChange={e =>
                                    onChange("props", {
                                        ...widgetProps,
                                        currency: e.target.value.toUpperCase()
                                    })
                                }
                                helperText="For example: INR, USD"
                                sx={{ mt: 2, mb: 2 }}
                            />
                        </>
                    )}
















            {widget.type === "datePicker" && (
                            <>
                                <Typography
                                    variant="subtitle1"
                                    sx={{ mt: 3, mb: 1 }}
                                >
                                    Date Picker Properties
                                </Typography>

                                <TextField
                                    fullWidth
                                    select
                                    label="Entity"
                                    value={
                                        widget.props?.entity || ""
                                    }
                                    onChange={(e) =>
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            entity: e.target.value,
                                            field: ""
                                        })
                                    }
                                    sx={{ mb: 2 }}
                                >
                                    <MenuItem value="">
                                        <em>Select entity</em>
                                    </MenuItem>

                                    {availableEntities.map(
                                        (entity) => (
                                            <MenuItem
                                                key={entity}
                                                value={entity}
                                            >
                                                {entity}
                                            </MenuItem>
                                        )
                                    )}
                                </TextField>

                                {widget.props?.entity && (
                                    <TextField
                                        fullWidth
                                        select
                                        label="Date Field"
                                        value={
                                            widget.props?.field || ""
                                        }
                                        onChange={(e) =>
                                            onChange("props", {
                                                ...(widget.props || {}),
                                                field: e.target.value
                                            })
                                        }
                                        sx={{ mb: 2 }}
                                    >
                                        <MenuItem value="">
                                            <em>Select date field</em>
                                        </MenuItem>

                                        {(
                                            entityMetadata[
                                                widget.props.entity
                                            ] || []
                                        )
                                            .filter(
                                                (field) =>
                                                    field.type === "date"
                                            )
                                            .map((field) => (
                                                <MenuItem
                                                    key={field.name}
                                                    value={field.name}
                                                >
                                                    {field.label ||
                                                        field.name}
                                                </MenuItem>
                                            ))}
                                    </TextField>
                                )}

                                <TextField
                                    fullWidth
                                    label="Label"
                                    value={
                                        widget.props?.label || ""
                                    }
                                    onChange={(e) =>
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            label: e.target.value
                                        })
                                    }
                                    sx={{ mb: 2 }}
                                />

                                <TextField
                                    fullWidth
                                    label="Default Value"
                                    type="date"
                                    value={
                                        widget.props?.defaultValue ||
                                        ""
                                    }
                                    onChange={(e) =>
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            defaultValue:
                                                e.target.value
                                        })
                                    }
                                    slotProps={{
                                        inputLabel: {
                                            shrink: true
                                        }
                                    }}
                                    sx={{ mb: 2 }}
                                />

                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={
                                                widget.props?.required ||
                                                false
                                            }
                                            onChange={(e) =>
                                                onChange("props", {
                                                    ...(widget.props || {}),
                                                    required:
                                                        e.target.checked
                                                })
                                            }
                                        />
                                    }
                                    label="Required"
                                />

                             <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={
                                                widget.props?.readOnly ||
                                                false
                                            }
                                            onChange={(e) =>
                                                onChange("props", {
                                                    ...(widget.props || {}),
                                                    readOnly:
                                                        e.target.checked
                                                })
                                            }
                                        />
                                    }
                                    label="Read Only"
                                />
                            </>
                        )}








            {widget.type === "detailGrid" && (
                            <>
                                <Typography
                                    variant="subtitle1"
                                    sx={{ mt: 3, mb: 1 }}
                                >
                                    Detail Grid Properties
                                </Typography>

                                <TextField
                                    fullWidth
                                    label="Detail Field"
                                    value={
                                        widget.props?.detailField ||
                                        "orderItems"
                                    }
                                    onChange={(e) =>
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            detailField: e.target.value
                                        })
                                    }
                                    sx={{ mb: 2 }}
                                />

                                <TextField
                                    select
                                    fullWidth
                                    label="Source Entity"
                                    value={
                                        widget.props?.source?.entity ||
                                        ""
                                    }
                                    onChange={(e) =>
                                        onChange("props", {
                                            ...(widget.props || {}),
                                            source: {
                                                ...(widget.props?.source || {}),
                                                entity: e.target.value,
                                                valueField: "",
                                                labelField: ""
                                            }
                                        })
                                    }
                                    sx={{ mb: 2 }}
                                >
                                    <MenuItem value="">
                                        <em>Select entity</em>
                                    </MenuItem>

                                    {availableEntities.map((entity) => (
                                        <MenuItem
                                            key={entity}
                                            value={entity}
                                        >
                                            {entity}
                                        </MenuItem>
                                    ))}
                                </TextField>
                                {widget.props?.source?.entity && (
                                            <>
                                                <TextField
                                                    select
                                                    fullWidth
                                                    label="Value Field"
                                                    value={
                                                        widget.props?.source?.valueField ||
                                                        ""
                                                    }
                                                    onChange={(e) =>
                                                        onChange("props", {
                                                            ...(widget.props || {}),
                                                            source: {
                                                                ...(widget.props?.source || {}),
                                                                valueField: e.target.value
                                                            }
                                                        })
                                                    }
                                                    sx={{ mb: 2 }}
                                                >
                                                    <MenuItem value="">
                                                        <em>Select value field</em>
                                                    </MenuItem>

                                                    {(
                                                        entityMetadata[
                                                            widget.props.source.entity
                                                        ] || []
                                                    ).map((field) => (
                                                        <MenuItem
                                                            key={field.name}
                                                            value={field.name}
                                                        >
                                                            {field.label || field.name}
                                                        </MenuItem>
                                                    ))}
                                                </TextField>

                                                <TextField
                                                    select
                                                    fullWidth
                                                    label="Label Field"
                                                    value={
                                                        widget.props?.source?.labelField ||
                                                        ""
                                                    }
                                                    onChange={(e) =>
                                                        onChange("props", {
                                                            ...(widget.props || {}),
                                                            source: {
                                                                ...(widget.props?.source || {}),
                                                                labelField: e.target.value
                                                            }
                                                        })
                                                    }
                                                    sx={{ mb: 2 }}
                                                >
                                                    <MenuItem value="">
                                                        <em>Select label field</em>
                                                    </MenuItem>

                                                    {(
                                                        entityMetadata[
                                                            widget.props.source.entity
                                                        ] || []
                                                    ).map((field) => (
                                                        <MenuItem
                                                            key={field.name}
                                                            value={field.name}
                                                        >
                                                            {field.label || field.name}
                                                        </MenuItem>
                                                    ))}
                                                </TextField>
                                            </>
                                        )}
                            </>
                        )}





                    










            {/* Layout */}

            {/* -------------------------------- */}
            {/* ACCORDION PROPERTIES */}
            {/* -------------------------------- */}

            { widget.type === "accordion" && (
                        <>
                            <Typography
                                variant="subtitle1"
                                sx={{
                                    mt: 3,
                                    mb: 1
                                }}
                            >
                                Accordion Properties
                            </Typography>

                            {/* Sections */}

                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mb: 1 }}
                            >
                                Sections
                            </Typography>

                            {(widget.sections || []).map(
                                (section, index) => (
                                    <Box
                                        key={section.id || index}
                                        sx={{
                                            mb: 2,
                                            p: 1.5,
                                            border: "1px solid #ddd",
                                            borderRadius: 1
                                        }}
                                    >

                                        <TextField
                                            fullWidth
                                            size="small"
                                            label={`Section ${index + 1} Title`}
                                            value={
                                                section.title || ""
                                            }
                                            onChange={(e) => {

                                                const sections =
                                                    structuredClone(
                                                        widget.sections || []
                                                    );

                                                sections[index].title =
                                                    e.target.value;

                                                onChange(
                                                    "sections",
                                                    sections
                                                );

                                            }}
                                            sx={{ mb: 1 }}
                                        />


                                        <TextField
                                            select
                                            fullWidth
                                            size="small"
                                            label="Initially Expanded"
                                            value={
                                                section.expanded
                                                    ? "yes"
                                                    : "no"
                                            }
                                            onChange={(e) => {

                                                const sections =
                                                    structuredClone(
                                                        widget.sections || []
                                                    );

                                                sections[index].expanded =
                                                    e.target.value === "yes";

                                                onChange(
                                                    "sections",
                                                    sections
                                                );

                                            }}
                                            sx={{ mb: 1 }}
                                        >
                                            <MenuItem value="yes">
                                                Yes
                                            </MenuItem>

                                            <MenuItem value="no">
                                                No
                                            </MenuItem>
                                        </TextField>


                                        {/* Delete Section */}

                                        <Button
                                            variant="outlined"
                                            color="error"
                                            size="small"
                                            fullWidth
                                            disabled={
                                                (widget.sections || [])
                                                    .length <= 1
                                            }
                                            onClick={() => {

                                                const sections =
                                                    (widget.sections || [])
                                                        .filter(
                                                            (_, i) =>
                                                                i !== index
                                                        );

                                                onChange(
                                                    "sections",
                                                    sections
                                                );

                                            }}
                                        >
                                            Delete Section
                                        </Button>

                                    </Box>
                                )
                            )}


                            {/* Add Section */}

                            <Button
                                variant="outlined"
                                fullWidth
                                onClick={() => {

                                    const sections =
                                        structuredClone(
                                            widget.sections || []
                                        );

                                    sections.push({
                                        id: `section_${Date.now()}`,
                                        title:
                                            `Section ${sections.length + 1}`,
                                        expanded: false,
                                        widgets: []
                                    });

                                    onChange(
                                        "sections",
                                        sections
                                    );

                                }}
                            >
                                + Add Section
                            </Button>

                        </>
                    )}














                    {/* -------------------------------- */}
                    {/* TABS PROPERTIES */}
                    {/* -------------------------------- */}

                    {widget.type === "tabs" && (

                        <>

                            <Typography
                                variant="subtitle1"
                                sx={{
                                    mt: 3,
                                    mb: 1
                                }}
                            >
                                Tabs Properties
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mb: 1 }}
                            >
                                Manage Tabs
                            </Typography>


                            {(widget.tabs || []).map((tab, index) => (

                                <Box
                                    key={tab.id || index}
                                    sx={{
                                        mb: 2,
                                        p: 1.5,
                                        border: "1px solid #ddd",
                                        borderRadius: 1
                                    }}
                                >

                                    {/* Tab Label */}

                                    <TextField
                                        fullWidth
                                        size="small"
                                        label={`Tab ${index + 1} Label`}
                                        value={tab.label || ""}
                                        onChange={(e) => {

                                            const tabs = structuredClone(
                                                widget.tabs || []
                                            );

                                            tabs[index].label = e.target.value;

                                            onChange("tabs", tabs);

                                        }}
                                        sx={{ mb: 1 }}
                                    />


                                    {/* Tab ID */}

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        ID: {tab.id}
                                    </Typography>


                                    {/* Reorder and Delete */}

                                    <Box
                                        sx={{
                                            display: "flex",
                                            gap: 1,
                                            mt: 1
                                        }}
                                    >

                                        <Button
                                            size="small"
                                            variant="outlined"
                                            disabled={index === 0}
                                            onClick={() => {

                                                const tabs = structuredClone(
                                                    widget.tabs || []
                                                );

                                                [
                                                    tabs[index - 1],
                                                    tabs[index]
                                                ] = [
                                                    tabs[index],
                                                    tabs[index - 1]
                                                ];

                                                onChange("tabs", tabs);

                                            }}
                                        >
                                            ↑
                                        </Button>


                                        <Button
                                            size="small"
                                            variant="outlined"
                                            disabled={
                                                index === (widget.tabs || []).length - 1
                                            }
                                            onClick={() => {

                                                const tabs = structuredClone(
                                                    widget.tabs || []
                                                );

                                                [
                                                    tabs[index],
                                                    tabs[index + 1]
                                                ] = [
                                                    tabs[index + 1],
                                                    tabs[index]
                                                ];

                                                onChange("tabs", tabs);

                                            }}
                                        >
                                            ↓
                                        </Button>


                                        <Button
                                            size="small"
                                            variant="outlined"
                                            color="error"
                                            disabled={
                                                (widget.tabs || []).length <= 1
                                            }
                                            onClick={() => {

                                                const tabs = (widget.tabs || [])
                                                    .filter((_, i) => i !== index);

                                                onChange("tabs", tabs);

                                            }}
                                        >
                                            Delete
                                        </Button>

                                    </Box>

                                </Box>

                            ))}


                            {/* Add Tab */}

                            <Button
                                variant="outlined"
                                fullWidth
                                onClick={() => {

                                    const tabs = structuredClone(
                                        widget.tabs || []
                                    );

                                    tabs.push({

                                        id: `tab_${Date.now()}`,

                                        label: `Tab ${tabs.length + 1}`,

                                        widgets: []

                                    });

                                    onChange("tabs", tabs);

                                }}
                            >
                                + Add Tab
                            </Button>

                        </>

                    )}




















            <Typography
                variant="subtitle1"
                sx={{ mt: 3, mb: 1 }}
            >
                Layout
            </Typography>

            <TextField
                select
                fullWidth
                label="Width"
                value={layout.md || 12}
                onChange={(e) =>
                    updateLayout("md", e.target.value)
                }
            >
                {Array.from({ length: 12 }, (_, i) => i + 1).map(
                    (columns) => (
                        <MenuItem
                            key={columns}
                            value={columns}
                        >
                            {columns} columns
                        </MenuItem>
                    )
                )}
            </TextField>

            {/* DELETE */}

            <Button
                variant="outlined"
                color="error"
                fullWidth
                onClick={onDelete}
            >
                Delete Widget
            </Button>

        </Box>
    );
}