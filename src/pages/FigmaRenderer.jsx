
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

function getNodeBackground(node) {
    const paint = node.fills?.find(p =>
        p.type === "SOLID" && p.visible !== false
    );

    return paint?.color
        ? toCssColor(paint.color)
        : node.style?.backgroundColor || "transparent";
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
    onUpdateNode,
    context = {},
    handlers = {}
}) {
/*
console.log('figma==',figma);
console.log('selectedNodeId==',selectedNodeId);
console.log('onSelectNode==',onSelectNode);
console.log('onUpdateNode',onUpdateNode);
*/


    const containerRef = useRef(null);
    const [scale, setScale] = useState(1);

    const [activeOrderStatus, setActiveOrderStatus] = useState("All");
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

function getOrderSummaryData() {

    const order = context.selectedOrder;

    if (!order) return {};

    const customer = (context.customers || []).find(
        c => Number(c.id) === Number(order.customer_id)
    );

    const items = (context.allOrderItems || []).filter(
        item => Number(item.order_id) === Number(order.id)
    );

    const batchIds = [
        ...new Set(
            items
                .map(item => item.discount_batch_id)
                .filter(Boolean)
        )
    ];

    console.log("SELECTED ORDER:", order);

    console.log("ORDER ITEMS:", items);

    console.log("DISCOUNT BATCHES:", context.discountBatches);

    console.log(
        "ITEM DISCOUNT BATCH IDS:",
        items.map(item => item.discount_batch_id)
    );

    const discountNames = batchIds.map(id => {
        const batch = (context.discountBatches || []).find(
            b => Number(b.id) === Number(id)
        );

        return batch?.discount_note || "";
    }).filter(Boolean);

    const subtotal = items.reduce(
        (sum, item) => sum + Number(item.amount || 0), 0
    );

    const discountTotal = items.reduce(
        (sum, item) => sum + Number(item.discount_amount || 0), 0
    );

    const netTotal = items.reduce(
        (sum, item) => sum + Number(item.final_amount || 0), 0
    );

    return {
        customer: customer?.name || order.customer_id__display || "",
        customerId: `CUST-${order.customer_id}`,
        discountNames: discountNames,

        subtotal: `$${subtotal.toFixed(2)}`,
        discountTotal: `-$${discountTotal.toFixed(2)}`,
        netTotal: `$${netTotal.toFixed(2)}`
    };
}
 
function getOrderRowData(order) {

    const items = (context.allOrderItems || []).filter(
        item => Number(item.order_id) === Number(order.id)
    );

    const discount = items.reduce(
        (sum, item) =>
            sum + Number(item.discount_amount || 0),
        0
    );

    const total = items.reduce(
        (sum, item) =>
            sum + Number(item.final_amount || 0),
        0
    );

    return {
        ...order,

        itemCount: String(items.length),

        discountDisplay: discount > 0
            ? `-$${discount.toFixed(2)}`
            : "—",

        totalAmount: total
    };
}


function resolveBindingValue(binding, item, itemName) {

    if (binding.fields) {
        const values = binding.fields.map(field =>
            resolveFieldValue(field, item, itemName)
        );

        return values.join(binding.separator ?? " ");
    }

    let value = resolveFieldValue(
        binding.field,
        item,
        itemName
    );

    if (binding.format === "currency") {
        value = `$${Number(value || 0).toFixed(2)}`;
    }

    return `${binding.prefix || ""}${value ?? ""}${binding.suffix || ""}`;
}


function resolveFieldValue(path, item, itemName) {

    const parts = String(path).split(".");

    if (parts[0] === itemName) {
        parts.shift();
    }

    return parts.reduce(
        (value, key) => value?.[key],
        item
    );
}

function bindTemplate(node, bindings, item = null, itemName = null) {

    const normalizeId = id => String(id).replaceAll("_", "");

    const bindingKey = Object.keys(bindings || {}).find(
        key => normalizeId(key) === normalizeId(node.id)
    );

    const binding = bindingKey
        ? bindings[bindingKey]
        : undefined;

    let textValue;

    if (binding !== undefined && node.type === "text") {
        textValue =
    typeof binding === "string"
        ? resolveFieldValue(binding, item, itemName)
        : resolveBindingValue(binding, item, itemName);
    }

    return {
        ...node,

        ...(node.type === "text" && bindingKey !== undefined
            ? { text: textValue }
            : {}),

        ...(Array.isArray(node.children)
            ? {
                children: node.children.map(child =>
                    bindTemplate(child, bindings, item, itemName)
                )
            }
            : {})
    };
}



function getTopCustomers() {

    const customers = context.customers || [];
    const orders = context.orders || [];
    const items = context.allOrderItems || [];

    const customerTotals = customers.map(customer => {

        const customerOrders = orders.filter(
            order => Number(order.customer_id) === Number(customer.id)
        );

        const orderIds = new Set(
            customerOrders.map(order => Number(order.id))
        );

        const customerItems = items.filter(
            item => orderIds.has(Number(item.order_id))
        );

        const totalAmount = customerItems.reduce(
            (sum, item) => sum + Number(item.final_amount || 0),
            0
        );

        return {
            ...customer,
            totalAmount,
            orderCount: customerOrders.length
        };
    });

    return customerTotals
        .filter(customer => customer.orderCount > 0)
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .slice(0, 3);
}


function renderRepeatItems(node, repeat, records, options = {}) {

    const normalizeId = id =>
        String(id).replaceAll("_", "");

    const getTemplate = record => {

        const templateName = options.getTemplateName
            ? options.getTemplateName(record)
            : (repeat.templates.default || repeat.templates.normal);

        return node.children.find(
            child =>
                normalizeId(child.id) === normalizeId(templateName)
        );
    };

    const horizontal = options.direction === "horizontal";

    const itemSize = horizontal
        ? Number(repeat.row?.width || 216)
        : Number(repeat.rowHeight || 47);

    const spacing = Number(node.autoLayout?.spacing ?? 0);

    const step = itemSize + spacing;

    return records.map((record, index) => {

        const template = getTemplate(record);

        if (!template) {
            console.error("Repeat template not found:", record);
            return null;
        }

        const clonedNode = bindTemplate(
            template,
            repeat.bindings,
            record,
            repeat.item
        );

        const recordKey = record[repeat.key] ?? index;

        return {
            ...clonedNode,
            id: `${clonedNode.id}_${recordKey}`,
            ...(horizontal
                ? { x: index * step }
                : { y: index * step }
            ),
            ...(options.runtimeField
                ? { [options.runtimeField]: record }
                : {})
        };
    }).filter(Boolean);
}




function getRepeatedRows(node) {


    console.log("REPEAT DEBUG:", {
    nodeId: node.id,
    repeat: node.repeat,
    source: context?.[node.repeat?.source],
    count: context?.[node.repeat?.source]?.length
});

    console.log("CONTEXT KEYS:", Object.keys(context || {}));
console.log("ORDERS:", context?.orders);
console.log("allORDERitems:", context?.allOrderItems);
console.log("allproducts:",context.products);
console.log("alldiscounts===",context.discountBatches);

    const repeat = node.repeat;

    if (!repeat) return null;


    if (repeat.source === "topCustomers") {

        const customers = getTopCustomers();

        return renderRepeatItems(
            node,
            repeat,
            customers,
            {
                direction: "horizontal"
            }
        );
    }





if (repeat.source === "allOrderItems") {

    const selectedOrderId = context.selectedOrder?.id;

    if (!selectedOrderId) return [];

    const items = (context.allOrderItems || []).filter(
        item => Number(item.order_id) === Number(selectedOrderId)
    );

    const enrichedItems = items.map(item => {

        const product = (context.products || []).find(
            p => Number(p.id) === Number(item.product_id)
        );

        return {
            ...item,
            product
        };
    });

    return renderRepeatItems(
        node,
        repeat,
        enrichedItems,
        {
            direction: "vertical"
        }
    );
}

if (repeat.source === "lowInventory") {

    const products = [...(context.products || [])]
        .sort((a, b) =>
            Number(a.stock_quantity || 0) -
            Number(b.stock_quantity || 0)
        )
        .slice(0, 4);

    return renderRepeatItems(
        node,
        repeat,
        products,
        {
            direction: "vertical"
        }
    );
}



if (repeat.source === "recentDiscounts") {

    const discounts = [...(context.discountBatches || [])]
        .sort((a, b) =>
            new Date(b.applied_at) - new Date(a.applied_at)
        )
        .slice(0, 4);

    return renderRepeatItems(
        node,
        repeat,
        discounts,
        {
            direction: "vertical"
        }
    );
}


    const orders = context[repeat.source];

            // Preserve the original static Designer preview
            if (!Array.isArray(orders)) return null;

            const filteredOrders = orders.filter(order => {

                const status = String(order.status || "").toLowerCase();

                switch (activeOrderStatus) {

                    case "Packing":
                        return ["approved", "submitted"].includes(status);

                    case "Shipped":
                        return status === "shipped";

                    case "Pending":
                        return status === "pending";

                    case "All":
                    default:
                        return true;
                }
            });

            const rankedOrders = [...filteredOrders].map(order => {

                const orderItems = (context.allOrderItems || []).filter(
                    item => Number(item.order_id) === Number(order.id)
                );

                const amount = orderItems.reduce(
                    (sum, item) => sum + Number(item.final_amount || 0),
                    0
                );

                return {
                    ...order,
                    _totalAmount: amount
                };

            }).sort((a, b) => b._totalAmount - a._totalAmount);

            const topOrders = rankedOrders.slice(0, 6).map(order => ({
                ...getOrderRowData(order),
                _runtimeOrder: order
            }));

            return renderRepeatItems(
                node,
                repeat,
                topOrders,
                {
                    direction: "vertical",
                    getTemplateName: order =>
                        Number(context.selectedOrder?.id) === Number(order.id)
                            ? repeat.templates.selected
                            : repeat.templates.normal,
                    runtimeField: "_runtimeOrder"
                }
            );
}

const repeatLayoutCache = new Map();

const getRepeatLayout = (node) => {
    if (!node?.repeat) return null;

    const key = String(node.id);

    if (repeatLayoutCache.has(key)) {
        return repeatLayoutCache.get(key);
    }

    const resolvedRows = getRepeatedRows(node);

    const rows = Array.isArray(resolvedRows) && resolvedRows.length > 0
        ? resolvedRows
        : null;

    const height = rows
        ? rows.length * Number(node.repeat.rowHeight || 47)
            + Math.max(0, rows.length - 1) *
              Number(node.autoLayout?.spacing ?? 0)
        : Number(node.height || 0);

    const rowHeight = Number(node.repeat.rowHeight || 47);
    const spacing = Number(node.autoLayout?.spacing ?? 0);

  //  const height = rows.length * rowHeight +  Math.max(0, rows.length - 1) * spacing;

    const result = {
        rows,
        height,
        extraHeight: height - Number(node.height || 0)
    };

    repeatLayoutCache.set(key, result);

    return result;
};



const calculateVerticalLayout = (node) => {
    if (!node) return node;

    const children = node.children || [];
    const direction = node.autoLayout?.direction;

    const repeatLayout = node.repeat
        ? getRepeatLayout(node)
        : null;

    const originalHeight = Number(node.height || 0);

    const actualHeight = repeatLayout
        ? Math.max(originalHeight, repeatLayout.height)
        : originalHeight;

    // Calculate nested children first
    const calculatedChildren = children.map(child =>
        calculateVerticalLayout(child)
    );

    // Preserve original layout for non-vertical containers
    if (direction !== "vertical") {
        return {
            ...node,
            height: actualHeight,
            children: calculatedChildren
        };
    }

    let accumulatedExtraHeight = 0;

    const layoutChildren = calculatedChildren.map((child, index) => {
        const originalChild = children[index];

        const originalChildHeight = Number(
            originalChild.height || 0
        );

        const childExtraHeight = Math.max(
            0,
            Number(child.height || 0) - originalChildHeight
        );

        const updatedChild = {
            ...child,
            y: Number(originalChild.y || 0) + accumulatedExtraHeight
        };

        accumulatedExtraHeight += childExtraHeight;

        return updatedChild;
    });

    return {
            ...node,
            height: Math.max(
                actualHeight,
                originalHeight + accumulatedExtraHeight
            ),
            children: layoutChildren
        };
};



const layoutTest = calculateVerticalLayout(figma);
const renderTree = layoutTest || figma;
/*
const findNode = (node, id) => {
    if (Number(node.id) === id) return node;

    for (const child of node.children || []) {
        const found = findNode(child, id);
        if (found) return found;
    }

    return null;
};

console.log("LAYOUT TEST EXECUTED");
const originalBody = findNode(figma, 1356);
const calculatedBody = findNode(layoutTest, 1356);


console.log("REPEAT ROW COUNT:", {
    selectedOrderId: context?.selectedOrder?.id,
    allOrderItemsCount: context?.allOrderItems?.length,
    repeatRowsCount: getRepeatLayout(originalBody)?.rows?.length,
    repeatHeight: getRepeatLayout(originalBody)?.height
});

*/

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
        console.log("RENDER NODE:", {
    id,
    name,
    type,
    childCount: children.length
});
        const positionStyle = {
            position: node._flowChild ? "relative" : "absolute",
            left: node._flowChild ? "auto" : x,
            top: node._flowChild ? "auto" : y,
            width: width || "auto",
            height: node._flowChild ? "auto" : (height || "auto"),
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
                    const nodeKey = String(id).replaceAll("_", "");

                    const orderTabTextMap = {
                        "1155": "All",
                        "1158": "Packing",
                        "1161": "Shipped",
                        "1164": "Pending"
                    };

                    const isActiveOrderTab =
                        orderTabTextMap[nodeKey] === activeOrderStatus;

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

                                const nodeKey = String(id).replaceAll("_", "");

                                const orderTabs = {
                                    "1155": "All",
                                    "1158": "Packing",
                                    "1161": "Shipped",
                                    "1164": "Pending"
                                };

                                if (orderTabs[nodeKey]) {
                                    setActiveOrderStatus(orderTabs[nodeKey]);
                                    console.log("ACTIVE STATUS:", orderTabs[nodeKey]);
                                }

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
                                    ...(orderTabTextMap[nodeKey]
                                        ? {
                                            color: isActiveOrderTab
                                                ? "#ffffff"
                                                : "#181d18"
                                        }
                                        : {}),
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
                                    ...context,
                                    formData,
                                    validationErrors: {},
                                    config: context.config
                                }}
                                handlers={{
                                    ...handlers,
                                    updateField
                                }}
                            />
                        </Box>
                    </Box>
                );
            }

            
            default: {
                const isSelected = selectedNodeId === id;
                const nodeKey = String(id).replaceAll("_", "");

                const tabStatusMap = {
                    "1153": "All",
                    "1156": "Packing",
                    "1159": "Shipped",
                    "1162": "Pending"
                };

                const isActiveTab =  tabStatusMap[nodeKey] === activeOrderStatus;
                const isContentLayout =  node.contentLayout === "vertical" || node._flowChild;
                const renderedChildren = node.repeat
                    ? (getRepeatedRows(node) ?? children)
                    : children;

                const repeatSpacing = Number(node.autoLayout?.spacing ?? 0);

                const repeatHeight = node.repeat
                    ? renderedChildren.length * Number(node.repeat.rowHeight || 47)
                        + Math.max(0, renderedChildren.length - 1) * repeatSpacing
                    : height;    
                return (
                    <Box
                        key={id}
                        sx={{
                            ...positionStyle,
                            ...(node.repeat
                                ? { height: repeatHeight }
                                : isContentLayout
                                    ? {
                                        height: "auto",
                                        display: "flex",
                                        flexDirection: "column"
                                    }
                                    : {}),
                            ...selectionStyle,
                            overflow: "visible",

                            backgroundColor: tabStatusMap[nodeKey]
                                    ? (isActiveTab ? "#004c22" : "#ebefe8")
                                    : getNodeBackground(node),

                            borderRadius:
                                cornerRadius ?? style.borderRadius ?? 0,

                            border: style.borderColor
                                ? `${style.borderWidth || 1}px solid ${style.borderColor}`
                                : "none",

                            zIndex: isSelected ? 1000 : "auto"
                        }}
                        onClick={(event) => {
                            event.stopPropagation();

                            const nodeKey = String(id).replaceAll("_", "");

                            const orderTabs = {
                                "1153": "All",
                                "1156": "Packing",
                                "1159": "Shipped",
                                "1162": "Pending",
                                "1165": "Delayed"
                            };

                            if (orderTabs[nodeKey]) {
                                setActiveOrderStatus(orderTabs[nodeKey]);
                            }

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

                       {renderedChildren.map(child => {

                            const normalizeId = id => String(id).replaceAll("_", "");
                            console.log(
                                "CHILD:",
                                child.id,
                                child.name,
                                child.type
                            );

                            const summary = getOrderSummaryData();

                            console.log("DISCOUNT NAMES:", summary.discountNames);
                            // Dynamic discount badges
                            if (normalizeId(child.id) === "1345") {

                                const summary = getOrderSummaryData();
                                const discounts = summary.discountNames || [];

                                return (
                                    <Box
                                        key="discount-badges"
                                        sx={{
                                            position: "absolute",
                                            left: child.x ?? 0,
                                            top: child.y ?? 0,
                                            width: child.width ?? 186,
                                            display: "flex",
                                            flexWrap: "wrap",
                                            alignContent: "flex-start",
                                            alignItems: "center",
                                            gap: "5px",
                                            minWidth: 0,
                                            zIndex: 1
                                        }}
                                    >
                                        {discounts.map((discount, index) => (
                                            <Box
                                                key={`${discount}-${index}`}
                                                sx={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    px: 1,
                                                    py: "3px",
                                                    border: "1px solid #d97706",
                                                    borderRadius: "12px",
                                                    backgroundColor: "#fffaf2",
                                                    color: "#904d00",
                                                    fontFamily: "Space Mono",
                                                    fontSize: "11px",
                                                    fontWeight: 600,
                                                    lineHeight: "16px",
                                                    whiteSpace: "nowrap"
                                                }}
                                            >
                                                {discount}
                                            </Box>
                                        ))}
                                    </Box>
                                );
                            }
                          //  const summary = getOrderSummaryData();

                            const summaryBindings = {
                                "1_341": `${summary.customer || ""} (${summary.customerId || ""})`,
                                "1_402": summary.subtotal || "$0.00",
                                "1_407": summary.discountTotal || "-$0.00",
                                "1_412": summary.netTotal || "$0.00",
                                "1_333": `ORD-${context.selectedOrder?.id || ""}`,
                            };

                        //    const normalizeId = id => String(id).replaceAll("_", "");

                            const key = Object.keys(summaryBindings).find(
                                id => normalizeId(id) === normalizeId(child.id)
                            );

                            const updatedChild = key && child.type === "text"
                                ? { ...child, text: summaryBindings[key] }
                                : child;

                           let adjustedChild = updatedChild;

                           return renderNode(
                                isContentLayout
                                    ? { ...adjustedChild, _flowChild: true }
                                    : adjustedChild
                            );
                        })}



                        {node._runtimeOrder && (
                            <Box
                                onClick={(event) => {
                                    event.stopPropagation();

                                    handlers.selectOrder?.(
                                        event,
                                        node._runtimeOrder
                                    );

                                    handlers.selectRecord?.(
                                        node._runtimeOrder,
                                        "orders"
                                    );
                                }}
                                sx={{
                                    position: "absolute",
                                    inset: 0,
                                    zIndex: 10,
                                    cursor: "pointer"
                                }}
                            />
                        )}



                        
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
              {(renderTree.children || []).map(node => renderNode(node))}
            </Box>
        </Box>
    );
}
