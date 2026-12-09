
import React, { useEffect, useRef, useState } from "react";
import { Box, Typography } from "@mui/material";

import {
    FormControl,
    InputLabel,
    Select,
    MenuItem 
} from "@mui/material";
import WidgetRenderer from "./WidgetRenderer";


function toCssColor(color) {
    if (!color) return null;

    if (typeof color === "string") return color;

    const { r = 0, g = 0, b = 0, a = 1 } = color;

    return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`;
}

function getPaintColor(paints = [], fallback = "#000000") {
    const paint = paints.find(p =>
        p.type === "SOLID" && p.visible !== false
    );

    return paint?.color
        ? toCssColor(paint.color)
        : fallback;
}

function getVectorViewBox(paths, width, height) {
    const bounds = paths
        .map(item => item.bounds)
        .filter(Boolean);

    if (!bounds.length) {
        return `0 0 ${width || 1} ${height || 1}`;
    }

    const minX = Math.min(...bounds.map(b => b.minX));
    const minY = Math.min(...bounds.map(b => b.minY));
    const maxX = Math.max(...bounds.map(b => b.maxX));
    const maxY = Math.max(...bounds.map(b => b.maxY));

    const viewWidth = Math.max(maxX - minX, 1);
    const viewHeight = Math.max(maxY - minY, 1);

    return `${minX} ${minY} ${viewWidth} ${viewHeight}`;
}

function VectorRenderer({ node }) {
    const vector = node.vector || {};

    const fillPaths = vector.fill || [];
    const strokePaths = vector.stroke || [];

    const allPaths = [...fillPaths, ...strokePaths];

    if (!allPaths.length) return null;

    const viewBox = getVectorViewBox(
        allPaths,
        node.width,
        node.height
    );

    return (
        <svg
            width="100%"
            height="100%"
            viewBox={viewBox}
            preserveAspectRatio="none"
            style={{
                display: "block",
                overflow: "visible"
            }}
        >
            {fillPaths.map((item, index) => (
                <path
                    key={`fill-${index}`}
                    d={item.path}
                    fill={getPaintColor(
                        item.paints,
                        node.style?.backgroundColor || "#000000"
                    )}
                    fillOpacity={item.paints?.[0]?.opacity ?? 1}
                    fillRule={
                        item.windingRule === "ODD"
                            ? "evenodd"
                            : "nonzero"
                    }
                />
            ))}

            {strokePaths.map((item, index) => (
                <path
                    key={`stroke-${index}`}
                    d={item.path}
                    fill={getPaintColor(
                        item.paints,
                        node.style?.backgroundColor || "#000000"
                    )}
                    fillRule={
                        item.windingRule === "ODD"
                            ? "evenodd"
                            : "nonzero"
                    }
                />
            ))}
        </svg>
    );
}

export default function FigmaRenderer({
    figma,
    selectedNodeId,
    onSelectNode,
    onUpdateNode
}) {
/*
console.log('figma==',figma);
console.log('selectedNodeId==',selectedNodeId);
console.log('onSelectNode==',onSelectNode);
console.log('onUpdateNode',onUpdateNode);
*/


    const containerRef = useRef(null);
    const [scale, setScale] = useState(1);


const [formData, setFormData] = useState({});

const updateField = (field, value) => {
    setFormData(prev => ({
        ...prev,
        [field]: value
    }));
};

    const dragRef = useRef(null);
    const designWidth = figma?.width || 1920;
    const designHeight = figma?.height || 1000;

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const observer = new ResizeObserver(entries => {
            const availableWidth = entries[0].contentRect.width;

            const nextScale = Math.min(
                availableWidth / designWidth,
                1
            );

            setScale(nextScale);
        });

        observer.observe(container);

        return () => observer.disconnect();
    }, [designWidth]);

    if (!figma) {
        return (
            <Typography color="error">
                Figma page configuration is missing.
            </Typography>
        );
    }

    
    const getImageUrl = image => {
        if (!image) return null;

        // Cloudinary or any other absolute URL
        if (/^https?:\/\//i.test(image)) {
            return image;
        }

        // Local Figma assets
        const base = import.meta.env.BASE_URL || "/";

        return `${base}${image.replace(/^\/+/, "")}`;
    };


    const getTextStyles = style => {
        const fontSize = style.fontSize || 16;

        let lineHeight = 1.4;

        if (style.lineHeight?.units === "PIXELS") {
            lineHeight = `${style.lineHeight.value}px`;
        } else if (style.lineHeight?.units === "PERCENT") {
            lineHeight = style.lineHeight.value / 100;
        }

        let letterSpacing = 0;

        if (style.letterSpacing?.units === "PIXELS") {
            letterSpacing = `${style.letterSpacing.value}px`;
        } else if (style.letterSpacing?.units === "PERCENT") {
            letterSpacing =
                `${fontSize * style.letterSpacing.value / 100}px`;
        }

        return {
            fontFamily: style.fontFamily || "inherit",
            fontSize,
            fontWeight: style.fontWeight || 400,
            fontStyle: style.fontStyle === "Italic" ? "italic" : "normal",
            color: style.color || "#000000",
            lineHeight,
            letterSpacing,
            textAlign: style.textAlign?.toLowerCase() || "left",
            textDecoration:
                style.textDecoration === "UNDERLINE"
                    ? "underline"
                    : style.textDecoration === "STRIKETHROUGH"
                        ? "line-through"
                        : "none",
            whiteSpace:
                style.textAutoResize === "WIDTH_AND_HEIGHT"
                    ? "pre"
                    : "pre-wrap",

            overflowWrap:
                style.textAutoResize === "WIDTH_AND_HEIGHT"
                    ? "normal"
                    : "break-word",

            wordBreak: "normal",
            m: 0
        };
    };






const getDragHandlers = (node) => ({
    onPointerDown: (event) => {
        // Do not start dragging from interactive controls
        if (
                event.target.closest(
                    "input, textarea, select, button, [role='button'], [role='combobox']"
                )
            ) {
                return;
            }

        event.stopPropagation();

        onSelectNode?.(node);

        dragRef.current = {
            nodeId: node.id,
            startPointerX: event.clientX,
            startPointerY: event.clientY,
            startNodeX: node.x || 0,
            startNodeY: node.y || 0
        };

        event.currentTarget.setPointerCapture(event.pointerId);
    },

    onPointerMove: (event) => {
        if (!dragRef.current) return;

        const drag = dragRef.current;

        const deltaX =
            (event.clientX - drag.startPointerX) / scale;

        const deltaY =
            (event.clientY - drag.startPointerY) / scale;

        const newX = drag.startNodeX + deltaX;
        const newY = drag.startNodeY + deltaY;

        onUpdateNode?.(drag.nodeId, "x", newX);
        onUpdateNode?.(drag.nodeId, "y", newY);
    },

    onPointerUp: (event) => {
        dragRef.current = null;

        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
    },

    onPointerCancel: () => {
        dragRef.current = null;
    }
});























    const renderNode = node => {
        if (!node) return null;

        const {
            id,
            type,
            name,
            x = 0,
            y = 0,
            width = 0,
            height = 0,
            text = "",
            style = {},
            children = [],
            image,
            altText,
            cornerRadius
        } = node;

        const positionStyle = {
            position: "absolute",
            left: x,
            top: y,
            width: width || "auto",
            height: height || "auto",
            boxSizing: "border-box",
            opacity: style.opacity ?? 1
        };
        const isSelected = selectedNodeId === id;

        const selectionStyle = {
            outline: isSelected ? "2px solid #1976d2" : "none",
            outlineOffset: "-2px",
            cursor: "pointer"
        };
        switch (type) {
            
                case "text": {
                    const verticalAlignment =
                        style.textAlignVertical === "CENTER"
                            ? "center"
                            : style.textAlignVertical === "BOTTOM"
                                ? "flex-end"
                                : "flex-start";

                    const isSelected = selectedNodeId === id;

                    return (
                        <Box
                            key={id}
                            sx={{
                                ...positionStyle,
                                ...selectionStyle,
                                display: "flex",
                                alignItems: verticalAlignment,
                                overflow: "visible",
                                zIndex: isSelected ? 1000 : "auto"
                            }}
                            onClick={(event) => {
                                event.stopPropagation();

                                console.log("TEXT CLICKED:", node.id, node.name);

                                onSelectNode?.(node);
                            }}
                        >
                            {/* Drag handle */}
                            {isSelected && (
                                <Box
                                    {...getDragHandlers(node)}
                                    sx={{
                                        position: "absolute",
                                        top: -26,
                                        left: 0,
                                        px: 1.5,
                                        py: 0.5,
                                        backgroundColor: "#1976d2",
                                        color: "#fff",
                                        borderRadius: "4px 4px 0 0",
                                        fontSize: "11px",
                                        fontWeight: 600,
                                        cursor: "grab",
                                        userSelect: "none",
                                        whiteSpace: "nowrap",
                                        zIndex: 1001,
                                        "&:active": {
                                            cursor: "grabbing"
                                        }
                                    }}
                                >
                                    ↕ Move
                                </Box>
                            )}

                            <Typography
                                component="div"
                                sx={{
                                    ...getTextStyles(style),
                                    width: "100%"
                                }}
                            >
                                {text}
                            </Typography>
                        </Box>
                    );
                }


                           
                case "rectangle": {
                    const isSelected = selectedNodeId === id;

                    return (
                        <Box
                            key={id}
                            sx={{
                                ...positionStyle,
                                ...selectionStyle,
                                overflow: "visible",
                                backgroundColor:
                                    style.backgroundColor || "transparent",
                                border: style.border || "none",
                                borderRadius: style.borderRadius || 0,
                                zIndex: isSelected ? 1000 : "auto"
                            }}
                            onClick={(event) => {
                                event.stopPropagation();
                                onSelectNode?.(node);
                            }}
                        >
                            {isSelected && (
                                <Box
                                    {...getDragHandlers(node)}
                                    sx={{
                                        position: "absolute",
                                        top: -26,
                                        left: 0,
                                        px: 1.5,
                                        py: 0.5,
                                        backgroundColor: "#1976d2",
                                        color: "#fff",
                                        borderRadius: "4px 4px 0 0",
                                        fontSize: "11px",
                                        fontWeight: 600,
                                        cursor: "grab",
                                        userSelect: "none",
                                        whiteSpace: "nowrap",
                                        zIndex: 1001,
                                        "&:active": {
                                            cursor: "grabbing"
                                        }
                                    }}
                                >
                                    ↕ Move
                                </Box>
                            )}
                        </Box>
                    );
                }


                      
            case "image": {
                const isSelected = selectedNodeId === id;

                return (
                    <Box
                        key={id}
                        sx={{
                            ...positionStyle,
                            ...selectionStyle,
                            overflow: "visible",
                            zIndex: isSelected ? 1000 : "auto",
                            backgroundColor:
                                style.backgroundColor || "transparent",
                            borderRadius: cornerRadius || 0
                        }}
                        onClick={(event) => {
                            event.stopPropagation();
                            onSelectNode?.(node);
                        }}
                    >
                        {isSelected && (
                            <Box
                                {...getDragHandlers(node)}
                                sx={{
                                    position: "absolute",
                                    top: -26,
                                    left: 0,
                                    px: 1.5,
                                    py: 0.5,
                                    backgroundColor: "#1976d2",
                                    color: "#fff",
                                    borderRadius: "4px 4px 0 0",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    cursor: "grab",
                                    userSelect: "none",
                                    whiteSpace: "nowrap",
                                    zIndex: 1001,
                                    "&:active": {
                                        cursor: "grabbing"
                                    }
                                }}
                            >
                                ↕ Move
                            </Box>
                        )}

                        {image && (
                            <Box
                                component="img"
                                src={getImageUrl(image)}
                                alt={altText || name || ""}
                                sx={{
                                    width: "100%",
                                    height: "100%",
                                    display: "block",
                                    objectFit: style.objectFit || "cover",
                                    opacity: node.fills?.[0]?.opacity ?? 1,
                                    borderRadius: cornerRadius || 0
                                }}
                            />
                        )}
                    </Box>
                );
            }


               
            case "vector": {
                const isSelected = selectedNodeId === id;

                return (
                    <Box
                        key={id}
                        sx={{
                            ...positionStyle,
                            ...selectionStyle,
                            overflow: "visible",
                            zIndex: isSelected ? 1000 : "auto"
                        }}
                        onClick={(event) => {
                            event.stopPropagation();
                            onSelectNode?.(node);
                        }}
                    >
                        {isSelected && (
                            <Box
                                {...getDragHandlers(node)}
                                sx={{
                                    position: "absolute",
                                    top: -26,
                                    left: 0,
                                    px: 1.5,
                                    py: 0.5,
                                    backgroundColor: "#1976d2",
                                    color: "#fff",
                                    borderRadius: "4px 4px 0 0",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    cursor: "grab",
                                    userSelect: "none",
                                    whiteSpace: "nowrap",
                                    zIndex: 1001,
                                    "&:active": {
                                        cursor: "grabbing"
                                    }
                                }}
                            >
                                ↕ Move
                            </Box>
                        )}

                        <VectorRenderer node={node} />
                    </Box>
                );
            }


                      
            case "component": {
                const widget = {
                    ...node,
                    type: node.componentType,
                    props: {
                        ...node.props,
                        field: node.props?.field || node.id
                    }
                };

                const isSelected = selectedNodeId === id;

                return (
                    <Box
                        key={id}
                        sx={{
                            ...positionStyle,
                            ...selectionStyle,
                            overflow: "visible",
                            zIndex: isSelected ? 1000 : "auto"
                        }}
                        onClick={(event) => {
                            event.stopPropagation();
                            onSelectNode?.(node);
                        }}
                    >
                        {/* Drag handle - visible only for selected component */}
                        {isSelected && (
                            <Box
                                {...getDragHandlers(node)}
                                sx={{
                                    position: "absolute",
                                    top: -26,
                                    left: 0,
                                    px: 1.5,
                                    py: 0.5,
                                    backgroundColor: "#1976d2",
                                    color: "#fff",
                                    borderRadius: "4px 4px 0 0",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    cursor: "grab",
                                    userSelect: "none",
                                    whiteSpace: "nowrap",
                                    zIndex: 1001,
                                    "&:active": {
                                        cursor: "grabbing"
                                    }
                                }}
                            >
                                ↕ Move
                            </Box>
                        )}

                        <Box
                            sx={{
                                width: "100%",
                                height: "100%",
                                minWidth: 0,
                                minHeight: 0
                            }}
                        >
                            <WidgetRenderer
                                widget={widget}
                                context={{
                                    formData,
                                    validationErrors: {}
                                }}
                                handlers={{
                                    updateField
                                }}
                            />
                        </Box>
                    </Box>
                );
            }

            
            default: {
                const isSelected = selectedNodeId === id;

                return (
                    <Box
                        key={id}
                        sx={{
                            ...positionStyle,
                            ...selectionStyle,
                            overflow: "visible",
                            zIndex: isSelected ? 1000 : "auto"
                        }}
                        onClick={(event) => {
                            event.stopPropagation();
                            onSelectNode?.(node);
                        }}
                    >
                        {/* Drag handle */}
                        {isSelected && (
                            <Box
                                {...getDragHandlers(node)}
                                sx={{
                                    position: "absolute",
                                    top: -26,
                                    left: 0,
                                    px: 1.5,
                                    py: 0.5,
                                    backgroundColor: "#1976d2",
                                    color: "#fff",
                                    borderRadius: "4px 4px 0 0",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    cursor: "grab",
                                    userSelect: "none",
                                    whiteSpace: "nowrap",
                                    zIndex: 1001,
                                    "&:active": {
                                        cursor: "grabbing"
                                    }
                                }}
                            >
                                ↕ Move
                            </Box>
                        )}

                        {children.map(child => renderNode(child))}
                    </Box>
                );
            }

        }
    };



    return (
        <Box
            ref={containerRef}
            sx={{
                position: "relative",
                width: "100%",
                height: designHeight * scale,
                overflow: "hidden",
                mx: "auto"
            }}
        >
            <Box
                sx={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    width: designWidth,
                    height: designHeight,
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                    backgroundColor:
                        figma.backgroundColor || "transparent"
                }}
            >
                {(figma.children || []).map(node => renderNode(node))}
            </Box>
        </Box>
    );
}
