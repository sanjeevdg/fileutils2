import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import {
    Box,
    Typography,
    Paper,Button,TextField
} from "@mui/material";

import DashboardRenderer from "../pages/DashboardRenderer";
import FigmaRenderer from "../pages/FigmaRenderer";
import ComponentPalette from "./ComponentPalette";
import PropertyPanel from "./PropertyPanel";
const API_URL = import.meta.env.VITE_API_URL;
import availableActions from "../config/availableActions";
//import PropertyPanel from "./PropertyPanel";

import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";


export default function Designer({
    config,
    context = {},
    handlers = {}
}) {


        const { name } = useParams();

    const initialConfigName = name || "";

        const [configName, setConfigName] =   useState(initialConfigName);
        const [isFigmaConfig, setIsFigmaConfig] = useState(false);
   // const availableActions = Object.keys(handlers);
        const [selectedFigmaNode, setSelectedFigmaNode] =    useState(null);
        const [figmaMode, setFigmaMode] = useState("design");


    const getDashboardTitle = (name) => {
        if (!name) return "";

        return name
            .replace(/[_-]+/g, " ")
            .replace(/\b\w/g, char => char.toUpperCase());
    };
    const makeDashboardTitle = (name) => {
        if (!name.trim()) return "";

        return name
            .trim()
            .replace(/[_-]+/g, " ")
            .replace(/\b\w/g, char => char.toUpperCase());
    };

    /*
     * Keep a private copy while designing.
     *
     * We do NOT modify the application's original
     * configuration directly.
     */
    const defaultConfig = {
	    pages: {
	        dashboard: {
	            type: "dashboard",
	            title: getDashboardTitle(configName),
	            widgets: []
	        }
	    }
	};

  
	const [fullConfig, setFullConfig] =
    useState(config || null);

    const [designerConfig, setDesignerConfig] =
        useState(null);

    const [loadingConfig, setLoadingConfig] =
        useState(!config);

    const [configError, setConfigError] =
        useState("");

    const [selectedWidgetId, setSelectedWidgetId] =
        useState(null);

    const [selectedRecord, setSelectedRecord] = useState(null);   
    const [selectedAccordionSection, setSelectedAccordionSection] =  useState(null);
    const [selectedTab, setSelectedTab] = useState(null);
    const [selectedModal, setSelectedModal] = useState(null);
    const [formData, setFormData] = useState({});
    const [formRecord, setFormRecord] = useState(null);

        const updateField = (fieldName, value) => {

            setFormData(prev => ({
                ...(prev || {}),
                [fieldName]: value
            }));

        };    
    /*
     * Keep designerConfig synchronized if the
     * parent loads a different YAML configuration.
     */



  const savePage = async () => {

    const pageName = name?.trim();

    if (!pageName) {
        alert("Could not determine page name from URL");
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/api/config/save`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: pageName.replace(/^['"]+|['"]+$/g, ""),
                    config: designerConfig
                })
            }
        );

        if (!response.ok) {
            throw new Error(
                `Save failed: ${response.status}`
            );
        }

        const result = await response.json();

        console.log("CONFIG SAVED:", result);

        alert(
            `Dashboard saved successfully as ${result.name}`
        );

    } catch (err) {

        console.error("SAVE CONFIG ERROR:", err);

        alert(
            `Failed to save dashboard: ${err.message}`
        );
    }
};


    
    useEffect(() => {

    async function initializeDesigner() {

        try {

            setLoadingConfig(true);
            setConfigError("");

            let dashboardConfig;

                if (initialConfigName) {
                    const dashboardResponse = await fetch(
                        `${API_URL}/api/config?name=${initialConfigName}`
                    );

                    if (!dashboardResponse.ok) {
                        throw new Error(
                            `Failed to load dashboard configuration: ${dashboardResponse.status}`
                        );
                    }

                    dashboardConfig = await dashboardResponse.json();

                    console.log(
                        "DESIGNER DASHBOARD CONFIG:",
                        dashboardConfig
                    );
                } else {
                    dashboardConfig = {
                        pages: {
                            dashboard: {
                                type: "dashboard",
                                title: "",
                                widgets: []
                            }
                        }
                    };

                    console.log(
                        "DESIGNER: creating blank dashboard"
                    );
                }

                const loadedConfig = config || dashboardConfig;

                // Detect Figma YAML
                const figmaPage = Object.values(
                    loadedConfig?.pages || {}
                ).find(page => page.type === "figma_page");

                setIsFigmaConfig(!!figmaPage);

                setDesignerConfig(loadedConfig);

                // Figma configurations don't require dashboard metadata.
               // if (figmaPage) {
               //     setFullConfig({});
               //     return;
               //  }

            /*
             * Load the master configuration containing
             * entities and field definitions.
             */
            const metadataResponse = await fetch(
                `${API_URL}/api/config?name=customer_master_detail`
            );

            if (!metadataResponse.ok) {
                throw new Error(
                    `Failed to load metadata configuration: ${metadataResponse.status}`
                );
            }

            const metadataConfig =
                await metadataResponse.json();

            console.log(
                "DESIGNER METADATA CONFIG:",
                metadataConfig
            );

            /*
             * This configuration is used only for
             * entity and field metadata.
             */
            setFullConfig(metadataConfig);

        } catch (err) {

            console.error(
                "Designer config error:",
                err
            );

            setConfigError(err.message);

        } finally {

            setLoadingConfig(false);
        }
    }

    initializeDesigner();

}, [config, initialConfigName]);


    const dashboard =
        designerConfig?.pages?.dashboard;

    const widgets =
        dashboard?.widgets || [];


    const entityMetadata =
        Object.entries(
            fullConfig?.entities || {}
        ).reduce((result, [entityName, entityConfig]) => {

            result[entityName] =
                (entityConfig.fields || []).map(
                    field => ({
                        name: field.name,
                        label: field.label || field.name,
                        type: field.type,
                        options: field.options || []
                    })
                );
                console.log('myresult',result);
            return result;

        }, {});    


    const getDefaultEntity = () => {
        return Object.keys(fullConfig?.entities || {})[0] || "";
    };

    const getEntityFields = (entity) => {
        return fullConfig?.entities?.[entity]?.fields || [];
    };

    const getDefaultFields = (entity) => {
        const fields = getEntityFields(entity);

        return {
            first: fields[0]?.name || "",
            second: fields[1]?.name || ""
        };
    };


    const addWidgetToSelectedParent = (widgets, selectedId, newWidget) => {

        for (const widget of widgets) {

            // -----------------------------
            // Container
            // -----------------------------
            if (
                widget.id === selectedId &&
                widget.type === "container"
            ) {
                if (!widget.children) {
                    widget.children = [];
                }

                widget.children.push(newWidget);
                return true;
            }



            // -----------------------------
            // Modal
            // -----------------------------
            if (
                widget.id === selectedId &&
                widget.type === "modal"
            ) {
                if (!widget.children) {
                    widget.children = [];
                }

                widget.children.push(newWidget);

                return true;
            }








            // -----------------------------
            // Accordion
            // -----------------------------
            if (
                widget.id === selectedId &&
                widget.type === "accordion"
            ) {
                if (!widget.sections) {
                    widget.sections = [];
                }

                if (!widget.sections[0]) {
                    widget.sections.push({
                        id: `section_${Date.now()}`,
                        title: "Section 1",
                        widgets: []
                    });
                }

                if (!widget.sections[0].widgets) {
                    widget.sections[0].widgets = [];
                }

                widget.sections[0].widgets.push(newWidget);

                return true;
            }

            // -----------------------------
            // Tabs
            // -----------------------------
            if (
                widget.id === selectedId &&
                widget.type === "tabs"
            ) {
                if (!widget.tabs) {
                    widget.tabs = [];
                }

                if (!widget.tabs[0]) {
                    widget.tabs.push({
                        id: `tab_${Date.now()}`,
                        label: "Tab 1",
                        widgets: []
                    });
                }

                if (!widget.tabs[0].widgets) {
                    widget.tabs[0].widgets = [];
                }

                widget.tabs[0].widgets.push(newWidget);

                return true;
            }
            // -----------------------------
            // Existing container children
            // -----------------------------
            if (widget.children?.length) {

                if (
                    addWidgetToSelectedParent(
                        widget.children,
                        selectedId,
                        newWidget
                    )
                ) {
                    return true;
                }
            }

            // -----------------------------
            // Accordion sections
            // -----------------------------
            if (widget.sections?.length) {

                for (const section of widget.sections) {

                    if (!section.widgets) {
                        section.widgets = [];
                    }

                    if (
                        addWidgetToSelectedParent(
                            section.widgets,
                            selectedId,
                            newWidget
                        )
                    ) {
                        return true;
                    }
                }
            }


            // -----------------------------
            // Existing Tabs children
            // -----------------------------
            if (widget.tabs?.length) {

                for (const tab of widget.tabs) {

                    if (
                        addWidgetToSelectedParent(
                            tab.widgets || [],
                            selectedId,
                            newWidget
                        )
                    ) {
                        return true;
                    }
                }
            }










        }

        return false;
    };

    /*
     * Add a new widget
     */
    const addWidget = (type) => {

            const id = `${type}_${Date.now()}`;

            const entity = getDefaultEntity();
            const fields = getDefaultFields(entity);

            const newWidget = {
                id,
                type,
                title: `New ${type}`,
                layout: {
                    xs: 12,
                    md: 6
                }
            };

            if (type === "stat") {

                newWidget.source = {
                    entity,
                    aggregate: "count"
                };

            }

            if (type === "chart") {

                newWidget.chart = {
                    type: "bar",
                    entity,
                    x: fields.first,
                    y: fields.second
                };

            }

            if (type === "table") {

                const entityFields =
                    getEntityFields(entity);

                newWidget.source = {
                    entity,
                    columns: entityFields
                        .slice(0, 3)
                        .map(field => ({
                            field: field.name,
                            label: field.label || field.name
                        })),
                    limit: 10
                };

            }



            
            // --------------------------------
            // EDITABLE DATA GRID
            // --------------------------------

            if (type === "editable_datagrid") {

                const entityFields =
                    getEntityFields(entity);

                newWidget.title = "Editable Data Grid";

                newWidget.source = {
                    entity,

                    columns: entityFields.map(field => ({
                        field: field.name,
                        headerName: field.label || field.name,
                        editor: "text",
                        editable: true
                    })),

                    limit: 10
                };

                newWidget.props = {
                    pageSize: 10,
                    editMode: "cell",
                    saveMode: "cell",
                    showSearch: true
                };

            }















            
            if (type === "images") {
                newWidget.title = "Multiple Images";

                newWidget.props = {
                    label: "Multiple Images",
                    formEntity: entity,
                    field: "images",
                    maxImages: 10
                };
            }
            if (type === "detail") {

                const entityFields =
                    getEntityFields(entity);

                newWidget.source = {
                    entity,
                    binding: "selectedRecord"
                };

                newWidget.fields =
                    entityFields
                        .slice(0, 4)
                        .map(field => ({
                            field: field.name,
                            label: field.label || field.name
                        }));

            }
            
            if (type === "productCard") {
                newWidget.title = "Product Card";

                newWidget.props = {
                    entity: "inventory",
                    titleField: "name",
                    descriptionField: "description",
                    priceField: "price",
                    imageField: "images",
                    skuField: "sku",
                    stockField: "stock_quantity",
                    columns: 3,
                    imageMode: "thumbnails",
                    showPrice: true,
                    showStock: true
                };
            }

            if (type === "typography") {

                newWidget.text = "New Text";

                newWidget.props = {
                    variant: "body1"
                };

            }

            if (type === "button") {

                newWidget.text = "Button";

                newWidget.props = {
                    variant: "contained"
                };

            }
            if (type === "container") {
                    newWidget.props = {
                        title: "Container"
                    };

                    newWidget.children = [];
                }

            if (type === "accordion") {
                    newWidget.sections = [
                        {
                            id: `section_${Date.now()}`,
                            title: "Section 1",
                            widgets: []
                        }
                    ];
                }    
            if (type === "tabs") {

                    newWidget.title = "New Tabs";

                    newWidget.tabs = [
                        {
                            id: `tab_general_${Date.now()}`,
                            label: "General",
                            widgets: []
                        },
                        {
                            id: `tab_details_${Date.now()}`,
                            label: "Details",
                            widgets: []
                        },
                        {
                            id: `tab_other_${Date.now()}`,
                            label: "Other",
                            widgets: []
                        }
                    ];
                }   

                if (type === "modal") {

                    newWidget.title = "New Modal";

                    newWidget.props = {
                        title: "Modal",
                        triggerText: "Open Modal",
                        maxWidth: "sm",
                        showCloseButton: true,
                        closeOnBackdropClick: true,
                        actions: []
                    };

                    newWidget.events = {
                        onOpen: "",
                        onClose: ""
                    };

                    newWidget.children = [];
                }
     
            if (type === "detailGrid") {

                    newWidget.title = "Order Items";

                    newWidget.props = {
                        detailField: "orderItems",
                        source: {
                            entity: "inventory",
                            valueField: "id",
                            labelField: "name"
                        }
                    };
                }    

            if (type === "datePicker") {

                    newWidget.title = "Date";

                    newWidget.props = {
                        field: "",
                        label: "Date",
                        defaultValue: "",
                        required: false,
                        readOnly: false
                    };
                }    








                setDesignerConfig(prev => {

                        const next = structuredClone(prev);

                        const widgets =
                            next.pages.dashboard.widgets || [];

                        /*
                         * Priority 1:
                         * Add to the currently selected Tabs tab.
                         */

                        if (selectedTab) {

                            const {
                                tabsId,
                                tabId
                            } = selectedTab;

                            next.pages.dashboard.widgets =
                                addWidgetToTab(
                                    widgets,
                                    tabsId,
                                    tabId,
                                    newWidget
                                );

                            return next;
                        }

                        /*
                         * Priority 2:
                         * Add to the currently selected Accordion section.
                         */

                        if (selectedAccordionSection) {

                            const {
                                accordionId,
                                sectionId
                            } = selectedAccordionSection;

                            next.pages.dashboard.widgets =
                                addWidgetToAccordionSection(
                                    widgets,
                                    accordionId,
                                    sectionId,
                                    newWidget
                                );

                            return next;
                        }

                        /*
                         * Priority 3:
                         * Normal widget/container behaviour.
                         */

                        const addedToParent =
                            selectedWidgetId &&
                            addWidgetToSelectedParent(
                                widgets,
                                selectedWidgetId,
                                newWidget
                            );

                        if (!addedToParent) {
                            widgets.push(newWidget);
                        }

                        next.pages.dashboard.widgets = widgets;

                        return next;
                    });




            setSelectedWidgetId(id);
        };


        const findWidgetById = (widgets, id) => {
            for (const widget of widgets || []) {

                if (widget.id === id) {
                    return widget;
                }

                // Normal nested children
                if (widget.children) {
                    const found = findWidgetById(widget.children, id);

                    if (found) {
                        return found;
                    }
                }

                // Accordion sections
                if (widget.type === "accordion" && widget.sections) {

                    for (const section of widget.sections) {

                        const found = findWidgetById(
                            section.widgets || [],
                            id
                        );

                        if (found) {
                            return found;
                        }
                    }
                }



                // Tabs
                if (widget.type === "tabs" && widget.tabs) {

                    for (const tab of widget.tabs) {

                        const found = findWidgetById(
                            tab.widgets || [],
                            id
                        );

                        if (found) {
                            return found;
                        }
                    }
                }











            }

            return null;
        };


        const updateWidgetInTree = (widgets, id, updates) => {

            return (widgets || []).map(widget => {

                // This is the widget being edited
                if (widget.id === id) {
                    return {
                        ...widget,
                        ...updates
                    };
                }

                let updatedWidget = widget;

                // Normal nested children
                if (widget.children) {

                    const updatedChildren = updateWidgetInTree(
                        widget.children,
                        id,
                        updates
                    );

                    updatedWidget = {
                        ...updatedWidget,
                        children: updatedChildren
                    };
                }

                // Accordion sections
                if (
                    widget.type === "accordion" &&
                    widget.sections
                ) {

                    const updatedSections = widget.sections.map(section => {

                        const updatedWidgets = updateWidgetInTree(
                            section.widgets || [],
                            id,
                            updates
                        );

                        return {
                            ...section,
                            widgets: updatedWidgets
                        };
                    });
                updatedWidget = {
                        ...updatedWidget,
                        sections: updatedSections
                    };
                }    
                // Tabs
                if (
                    widget.type === "tabs" &&
                    widget.tabs
                ) {

                    const updatedTabs = widget.tabs.map(tab => {

                        return {
                            ...tab,

                            widgets: updateWidgetInTree(
                                tab.widgets || [],
                                id,
                                updates
                            )
                        };
                    });

                    updatedWidget = {
                        ...updatedWidget,
                        tabs: updatedTabs
                    };
                }

    
                

                return updatedWidget;
            });
        };





        const addWidgetToAccordionSection = (
                widgets,
                accordionId,
                sectionId,
                newWidget
            ) => {

                return (widgets || []).map(widget => {

                    if (
                        widget.id === accordionId &&
                        widget.type === "accordion"
                    ) {

                        return {
                            ...widget,

                            sections: (widget.sections || []).map(section => {

                                if (section.id !== sectionId) {
                                    return section;
                                }

                                return {
                                    ...section,
                                    widgets: [
                                        ...(section.widgets || []),
                                        newWidget
                                    ]
                                };
                            })
                        };
                    }

                    // Continue searching inside normal containers
                    if (widget.children) {

                        return {
                            ...widget,

                            children: addWidgetToAccordionSection(
                                widget.children,
                                accordionId,
                                sectionId,
                                newWidget
                            )
                        };
                    }

                    // Continue searching inside nested accordions
                    if (
                        widget.type === "accordion" &&
                        widget.sections
                    ) {

                        return {
                            ...widget,

                            sections: widget.sections.map(section => {

                                return {
                                    ...section,

                                    widgets: addWidgetToAccordionSection(
                                        section.widgets || [],
                                        accordionId,
                                        sectionId,
                                        newWidget
                                    )
                                };
                            })
                        };
                    }

                    return widget;
                });
            };


const addWidgetToTab = (
    widgets,
    tabsId,
    tabId,
    newWidget
) => {

    return (widgets || []).map(widget => {

        // We found the target Tabs widget
        if (
            widget.id === tabsId &&
            widget.type === "tabs"
        ) {

            return {
                ...widget,

                tabs: (widget.tabs || []).map(tab => {

                    if (tab.id !== tabId) {
                        return tab;
                    }

                    return {
                        ...tab,
                        widgets: [
                            ...(tab.widgets || []),
                            newWidget
                        ]
                    };

                })
            };
        }

        // Search inside Container children
        if (widget.children) {

            return {
                ...widget,

                children: addWidgetToTab(
                    widget.children,
                    tabsId,
                    tabId,
                    newWidget
                )
            };
        }

        // Search inside Accordion sections
        if (widget.sections) {

            return {
                ...widget,

                sections: widget.sections.map(section => ({
                    ...section,

                    widgets: addWidgetToTab(
                        section.widgets || [],
                        tabsId,
                        tabId,
                        newWidget
                    )
                }))
            };
        }

        // Search inside nested Tabs
        if (widget.tabs) {

            return {
                ...widget,

                tabs: widget.tabs.map(tab => ({
                    ...tab,

                    widgets: addWidgetToTab(
                        tab.widgets || [],
                        tabsId,
                        tabId,
                        newWidget
                    )
                }))
            };
        }

        return widget;
    });
};



        const deleteWidgetFromTree = (widgets, id) => {

            return (widgets || [])
                .filter(widget => widget.id !== id)
                .map(widget => {

                    let updatedWidget = widget;

                    // Normal nested children
                    if (widget.children) {

                        updatedWidget = {
                            ...updatedWidget,
                            children: deleteWidgetFromTree(
                                widget.children,
                                id
                            )
                        };
                    }

                    // Accordion sections
                    if (
                        widget.type === "accordion" &&
                        widget.sections
                    ) {

                        const updatedSections = widget.sections.map(section => {

                            return {
                                ...section,
                                widgets: deleteWidgetFromTree(
                                    section.widgets || [],
                                    id
                                )
                            };
                        });

                        updatedWidget = {
                            ...updatedWidget,
                            sections: updatedSections
                        };
                    }



                    // Tabs
                        if (
                            widget.type === "tabs" &&
                            widget.tabs
                        ) {

                            updatedWidget = {
                                ...updatedWidget,

                                tabs: widget.tabs.map(tab => ({
                                    ...tab,

                                    widgets: deleteWidgetFromTree(
                                        tab.widgets || [],
                                        id
                                    )
                                }))
                            };
                        }

                    return updatedWidget;
                });
        };



    /*
     * Find currently selected widget
     */
    const selectedWidget =
        findWidgetById(
            designerConfig?.pages?.dashboard?.widgets || [],
            selectedWidgetId
        );

        console.log("SELECTED WIDGET:", selectedWidget);
    /*
     * Change a property of selected widget
     */
    const updateWidget = (key, value) => {

            setDesignerConfig(prev => {

                const next = structuredClone(prev);

                const widgets =
                    next.pages.dashboard.widgets || [];

                const updatedWidgets =
                    updateWidgetInTree(
                        widgets,
                        selectedWidgetId,
                        {
                            [key]: value
                        }
                    );

                next.pages.dashboard.widgets =
                    updatedWidgets;

                return next;
            });
        };


    /*
     * Delete selected widget
     */
    const deleteWidget = () => {

            if (!selectedWidgetId) {
                return;
            }

            setDesignerConfig(prev => {

                const next = structuredClone(prev);

                const widgets =
                    next.pages.dashboard.widgets || [];

                next.pages.dashboard.widgets =
                    deleteWidgetFromTree(
                        widgets,
                        selectedWidgetId
                    );

                return next;
            });

            setSelectedWidgetId(null);
        };

    /*
 * Move widget up or down
 */
    const moveWidget = (index, direction) => {

        setDesignerConfig(prev => {

            const next = structuredClone(prev);

            const widgets =
                next.pages.dashboard.widgets || [];

            const newIndex =
                direction === "up"
                    ? index - 1
                    : index + 1;

            // Already at the boundary
            if (
                newIndex < 0 ||
                newIndex >= widgets.length
            ) {
                return prev;
            }

            // Swap widgets
            [
                widgets[index],
                widgets[newIndex]
            ] = [
                widgets[newIndex],
                widgets[index]
            ];

            return next;
        });
    };

   
    /*
     * IMPORTANT:
     *
     * DashboardRenderer doesn't currently know
     * anything about designer selection.
     *
     * For this first test, we use a wrapper around
     * each widget only to capture clicks.
     *
     * We therefore temporarily render the dashboard
     * ourselves using the same WidgetRenderer.
     */


if (loadingConfig) {
    return (
        <Box sx={{ p: 4 }}>
            <Typography>
                Loading designer configuration...
            </Typography>
        </Box>
    );
}

if (configError) {
    return (
        <Box sx={{ p: 4 }}>
            <Typography color="error">
                {configError}
            </Typography>
        </Box>
    );
}


// --------------------------------
// FIGMA DESIGNER
// --------------------------------

console.log("===== FIGMA DESIGNER DEBUG =====");

console.log("isFigmaConfig:", isFigmaConfig);

console.log("designerConfig:", designerConfig);

console.log(
    "Figma pages:",
    Object.values(designerConfig?.pages || {})
);


if (isFigmaConfig && designerConfig) {

    const figmaPage = Object.values(
        designerConfig.pages || {}
    ).find(page => page.type === "figma_page");


console.log("FIGMA PAGE:", figmaPage);
console.log("FIGMA DATA:", figmaPage?.figma);
console.log("FIGMA CHILDREN:", figmaPage?.figma?.children);
console.log(
    "FIGMA CHILD COUNT:",
    figmaPage?.figma?.children?.length
);


const updateFigmaNode = (field, value, nodeId = selectedFigmaNode?.id) => {


    const selectedId = nodeId;

    if (!selectedId) return;
    
    setDesignerConfig(prev => {

        if (!prev) return prev;

        const next = {
            ...prev,
            pages: { ...prev.pages }
        };

        const pageEntry = Object.entries(next.pages).find(
            ([, page]) => page.type === "figma_page"
        );

        if (!pageEntry) return prev;

        const [pageKey, page] = pageEntry;

        const updateNode = (node) => {

            if (node.id === selectedId) {
                return {
                    ...node,
                    [field]: value
                };
            }

            if (Array.isArray(node.children)) {
                return {
                    ...node,
                    children: node.children.map(updateNode)
                };
            }

            return node;
        };

        next.pages[pageKey] = {
            ...page,
            figma: {
                ...page.figma,
                children: (page.figma.children || []).map(updateNode)
            }
        };

        return next;
    });

if (field === "name") {
    console.log("UPDATED FIGMA NODE NAME:", selectedId, value);
}
    // Keep the selected properties panel synchronized
    setSelectedFigmaNode(prev =>
        prev?.id === selectedId
            ? { ...prev, [field]: value }
            : prev
    );
};




const addFigmaComponent = (componentType, metadata = {}) => {

    const newNode = {
        id: `component_${Date.now()}`,
        type: "component",
        componentType,
        name: metadata.label || componentType,
        x: 100,
        y: 100,
        width: 220,
        height: 48,
        props: {
            label: metadata.label || componentType,
            ...(componentType === "select" && {
                options: ["Option 1", "Option 2", "Option 3"]
            })
        }
    };

    setDesignerConfig(prev => {

        if (!prev) return prev;

        const next = {
            ...prev,
            pages: { ...prev.pages }
        };

        const pageEntry = Object.entries(next.pages).find(
            ([, page]) => page.type === "figma_page"
        );

        if (!pageEntry) return prev;

        const [pageKey, page] = pageEntry;

        next.pages[pageKey] = {
            ...page,
            figma: {
                ...page.figma,
                children: [
                    ...(page.figma.children || []),
                    newNode
                ]
            }
        };

        return next;
    });

    setSelectedFigmaNode(newNode);

    console.log("ADDED FIGMA COMPONENT:", newNode);
};


const deleteFigmaNode = () => {

    const selectedId = selectedFigmaNode?.id;

    if (!selectedId) return;

    setDesignerConfig(prev => {

        if (!prev) return prev;

        const next = {
            ...prev,
            pages: { ...prev.pages }
        };

        const pageEntry = Object.entries(next.pages).find(
            ([, page]) => page.type === "figma_page"
        );

        if (!pageEntry) return prev;

        const [pageKey, page] = pageEntry;

        const removeNode = (nodes) => {
            return (nodes || [])
                .filter(node => node.id !== selectedId)
                .map(node => ({
                    ...node,
                    ...(Array.isArray(node.children) && {
                        children: removeNode(node.children)
                    })
                }));
        };

        next.pages[pageKey] = {
            ...page,
            figma: {
                ...page.figma,
                children: removeNode(page.figma.children)
            }
        };

        return next;
    });

    setSelectedFigmaNode(null);

    console.log("DELETED FIGMA NODE:", selectedId);
};


    return (
    <Box sx={{ height: "100vh", overflow: "hidden" }}>

       {/* Header */}
        <Box
            sx={{
                height: 64,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                px: 3,
                borderBottom: "1px solid #ddd"
            }}
        >
            <Typography variant="h6">
                Figma Designer — {figmaPage?.title}
            </Typography>

            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>

                <ToggleButtonGroup
                    value={figmaMode}
                    exclusive
                    size="small"
                    onChange={(event, newMode) => {
                        if (newMode !== null) {
                            setFigmaMode(newMode);
                        }
                    }}
                >
                    <ToggleButton value="design">
                        Design
                    </ToggleButton>

                    <ToggleButton value="preview">
                        Preview
                    </ToggleButton>
                </ToggleButtonGroup>

                <Button
                    variant="contained"
                    onClick={savePage}
                >
                    Save Figma YAML
                </Button>

            </Box>
        </Box>

        {/* Main Designer Area */}
        
        {/* Main Designer Area */}
        <Box
            sx={{
                display: "grid",
                gridTemplateColumns:
                    figmaMode === "design"
                        ? "220px minmax(0, 1fr) 320px"
                        : "minmax(0, 1fr)",
                height: "calc(100vh - 64px)",
                overflow: "hidden"
            }}
        >

            {/* Component Palette */}
            <Box
                sx={{
                    borderRight: "1px solid #ddd",
                    overflow: "auto",
                    bgcolor: "#fff"
                }}
            >
                {figmaMode === "design" && (
                    <Box
                        sx={{
                            borderRight: "1px solid #ddd",
                            overflow: "auto",
                            bgcolor: "#fff"
                        }}
                    >
                        <ComponentPalette
                            mode="figma"
                            onAdd={addFigmaComponent}
                        />
                    </Box>
                )}
            </Box>

            {/* Figma Canvas */}
            <Box
                sx={{
                    minWidth: 0,
                    overflow: "auto",
                    bgcolor: "#eeeeee",
                    p: 3
                }}
            >
                <Paper
                    elevation={1}
                    sx={{
                        width: "100%",
                        overflow: "hidden"
                    }}
                >
                    <FigmaRenderer
                        figma={figmaPage?.figma}
                        selectedNodeId={selectedFigmaNode?.id}
                        onSelectNode={(node) => {
                            console.log("SELECTED NODE:", node);
                            setSelectedFigmaNode(node);
                        }}
                        onUpdateNode={(nodeId, field, value) => {
                            updateFigmaNode(field, value, nodeId);
                        }}
                        onDeleteNode={deleteFigmaNode}
                    />
                </Paper>
            </Box>

            {/* Figma Properties */}
            {figmaMode === "design" && (
                <Box
                    sx={{
                        borderLeft: "1px solid #ddd",
                        bgcolor: "#fff",
                        overflow: "auto",
                        p: 2
                    }}
                >
                    <PropertyPanel
                            key={selectedFigmaNode?.id ?? "no-selection"}
                            selectedNode={selectedFigmaNode}
                            onUpdateNode={updateFigmaNode}
                            onDeleteNode={deleteFigmaNode}
                        />
                </Box>
            )}

        </Box>


    </Box>
);
}

console.log("DESIGNER HANDLERS:", {
    updateField,
    formData
});
console.log("FORM DATA:", formData);
console.log("DESIGNER CONFIG:", designerConfig);
console.log("ENTITY METADATA:", entityMetadata);
console.log("DESIGNER SELECTED RECORD:", selectedRecord);
console.log("MYCNTEXT:", context);
    return (
        <Box sx={{ height: "100vh" }}>

            {/* -------------------------------- */}
            {/* Designer Header */}
            {/* -------------------------------- */}

            <Box
                sx={{
                    height: 64,
                    borderBottom: "1px solid #ddd",
                    display: "flex",
                    alignItems: "center",
                    px: 2,
                    justifyContent: "space-between"
                }}
            >
                <Typography variant="h6">
                    Customer Dashboard Designer
                </Typography>


                <TextField
                    size="small"
                    label="Configuration Name"
                    value={configName}
                     onChange={(e) => {
                        const value = e.target.value;

                        setConfigName(value);

                        setDesignerConfig(prev => {
                            if (!prev) return prev;

                            return {
                                ...prev,
                                pages: {
                                    ...prev.pages,
                                    dashboard: {
                                        ...prev.pages.dashboard,
                                        title: makeDashboardTitle(value)
                                    }
                                }
                            };
                        });
                    }}
                    sx={{ width: 450,marginLeft:60 }}
                />


                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 2
                    }}
                >
                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >
                        {widgets.length} widgets
                    </Typography>

                    <Button
                        variant="contained"
                        onClick={savePage}
                    >
                        Save Page
                    </Button>
                </Box>
            </Box>


            {/* -------------------------------- */}
            {/* Main Designer */}
            {/* -------------------------------- */}

            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: "220px 1fr 280px",
                    height: "calc(100vh - 64px)"
                }}
            >

                {/* Palette */}

                <ComponentPalette
                    onAdd={addWidget}
                />


                {/* Canvas */}

                <Box
                    sx={{
                        p: 3,
                        overflow: "auto",
                        bgcolor: "#f5f5f5"
                    }}
                >

                        <Paper
                                elevation={0}
                                sx={{
                                    minHeight: "100%",
                                    p: 2,
                                    bgcolor: "white"
                                }}
                            >
                                <DashboardRenderer
                                    node={dashboard}
                                    context={{
                                        ...context,
                                        formData,
                                        config: designerConfig
                                    }}
                                    handlers={{
                                        ...handlers,
                                        updateField,
                                        selectRecord: setSelectedRecord
                                    }}
                                    
                                    onWidgetSelect={(widget, selectionInfo) => {

                                        // Tabs selection
                                        if (selectionInfo?.tabsId) {

                                            setSelectedTab(selectionInfo);
                                            setSelectedAccordionSection(null);

                                        } else {

                                            setSelectedTab(null);
                                        }

                                        // Accordion selection
                                        if (selectionInfo?.accordionId) {

                                            setSelectedAccordionSection(selectionInfo);
                                            setSelectedTab(null);

                                        } else if (!selectionInfo?.tabsId) {

                                            setSelectedAccordionSection(null);
                                        }

                                        // Modal selection
                                        if (selectionInfo?.modalId) {

                                            setSelectedModal(selectionInfo);

                                        } else {

                                            setSelectedModal(null);
                                        }

                                        // Selected widget
                                        if (widget) {
                                            setSelectedWidgetId(widget.id);
                                        } else {
                                            setSelectedWidgetId(null);
                                        }

                                    }}

                                    onWidgetMove={moveWidget}
                                    selectedWidgetId={selectedWidgetId}
                                />
                            </Paper>

                </Box>


                {/* Properties */}

                <PropertyPanel
                    widget={selectedWidget}
                    onChange={updateWidget}
                    onDelete={deleteWidget}
                    entityMetadata={entityMetadata}
                    availableActions={availableActions}
                    onSelectWidget={(child, parentId) => {

                        setSelectedModal({
                            modalId: parentId
                        });

                        setSelectedWidgetId(child.id);

                    }}
                />
            </Box>

        </Box>
    );
}

