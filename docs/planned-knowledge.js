"use strict";
// Editorial summaries of the published public-safe plans; not new approved scope.
const AtlasPlannedKnowledge={
  "todo-app": {
    "hash": "ed2bce41864c25ad4de86db35dd4b0ebf322f71c104bc7c0ae3473a826948d56",
    "features": [
      [
        "FR-01",
        "Todo list",
        "See all personal todos in a responsive list, including an empty state."
      ],
      [
        "FR-02",
        "Create, edit & delete",
        "Manage a todo with a required title, description and optional deadline. Confirm deletion."
      ],
      [
        "FR-03",
        "Completion",
        "Mark a todo completed or incomplete."
      ],
      [
        "FR-04",
        "Search",
        "Find todos by title."
      ],
      [
        "FR-05",
        "Status filters",
        "View all, completed or incomplete todos."
      ],
      [
        "FR-06",
        "Statistics",
        "See total, completed and remaining counts."
      ],
      [
        "FR-07",
        "Deadlines",
        "Set an optional deadline and identify overdue incomplete todos."
      ],
      [
        "FR-08",
        "Appearance",
        "Switch light/dark theme; keep the selection across reloads."
      ]
    ],
    "stories": [
      [
        "Manage my todos",
        "As a user, I want to create, edit and delete todos so I can maintain my personal list.",
        "Open list → create or edit a todo → save → updated list; deletion requires confirmation."
      ],
      [
        "Track completion and deadlines",
        "As a user, I want to mark completion and see overdue items so I can track unfinished work.",
        "View list → toggle completion → check remaining and overdue items."
      ],
      [
        "Find and review work",
        "As a user, I want to search, filter and see counts so I can find relevant todos and understand my workload.",
        "Enter search or select status → see matching list; statistics show global counts."
      ],
      [
        "Personalize appearance",
        "As a user, I want to choose light or dark mode so the interface remembers my preference.",
        "Switch theme → reload → selected theme is retained."
      ]
    ],
    "layers": [
      [
        "Presentation",
        "Angular",
        "Responsive shell, list, forms, search, filters, statistics and theme."
      ],
      [
        "Application API",
        "ASP.NET Core Web API",
        "REST operations, validation, completion and query contracts."
      ],
      [
        "Persistence",
        "EF Core",
        "Todo entity, DbContext and migrations."
      ],
      [
        "Storage",
        "SQLite",
        "Persistent Todo records."
      ]
    ],
    "notes": [
      "Typed Angular models and mock service share REST contracts with the backend.",
      "The frontend uses real APIs for the integrated application and handles loading and error states.",
      "Theme preference is browser-local, not part of the Todo database."
    ],
    "components": [
      [
        "Todo experience",
        "List, create/edit forms, deletion confirmation and completion toggle."
      ],
      [
        "Search & summaries",
        "Title search, status filters and global statistics."
      ],
      [
        "Frontend data access",
        "Typed models, HTTP integration and development mocks."
      ],
      [
        "Todo API",
        "Read, create, update, delete and completion operations."
      ],
      [
        "Query & statistics",
        "Collection filters and aggregate counts."
      ],
      [
        "Persistence",
        "Todo entity, database context and migrations."
      ],
      [
        "Appearance",
        "CSS variable themes and localStorage."
      ]
    ],
    "apis": [
      [
        "GET",
        "Todo collection and detail",
        "Retrieve todos; collection supports title search and status filtering."
      ],
      [
        "POST",
        "Create todo",
        "Validate title; accept optional deadline."
      ],
      [
        "PUT",
        "Update todo",
        "Preserve completion state and creation timestamp."
      ],
      [
        "DELETE",
        "Delete todo",
        "Remove selected todo."
      ],
      [
        "PATCH",
        "Completion",
        "Set completion status."
      ],
      [
        "Not specified",
        "Statistics",
        "Global total, completed and remaining counts."
      ]
    ],
    "entities": [
      {
        "name": "Todo",
        "fields": [
          [
            "Id",
            "integer",
            "Record identifier"
          ],
          [
            "Title",
            "string",
            "Required; empty title rejected"
          ],
          [
            "Description",
            "string",
            "Todo description"
          ],
          [
            "IsCompleted",
            "boolean",
            "Completion state"
          ],
          [
            "CreatedAt",
            "DateTime",
            "Creation timestamp"
          ],
          [
            "Deadline",
            "nullable DateTime",
            "Optional due date"
          ]
        ]
      }
    ],
    "state": [
      "SQLite stores Todo records across application restarts.",
      "Browser localStorage retains light/dark preference.",
      "Overdue indication applies to incomplete todos with a passed deadline."
    ],
    "relationships": []
  },
  "personal-expense-tracker": {
    "hash": "a8a6a997671e9a4fe579677a79ca25f4e057cf9f7fd670a7658bde696c4b1536",
    "features": [
      [
        "FR-001",
        "Transactions",
        "Create, edit and delete income/expense records with amount, date, category and optional description."
      ],
      [
        "FR-002",
        "Categories",
        "Manage income and expense categories; protect referenced categories."
      ],
      [
        "FR-003",
        "Dashboard & reports",
        "View monthly income, expenses, balance and category breakdown; choose a month."
      ],
      [
        "FR-004",
        "Transaction history",
        "Search descriptions, filter by date/type/category and sort by date."
      ],
      [
        "FR-005",
        "Monthly budget",
        "Set a monthly spending limit and see spent, remaining, usage percentage and overspending."
      ],
      [
        "FR-006",
        "CSV export",
        "Export the filtered history with UTF-8 and Vietnamese character support."
      ]
    ],
    "stories": [
      [
        "Record income and expenses",
        "As a user, I want to manage transactions so I can track my finances.",
        "Select a compatible category → enter amount and date → save → summaries reflect the change."
      ],
      [
        "Organize categories",
        "As a user, I want to organize income and expenses into categories.",
        "Create or edit categories; unused categories may be deleted, referenced categories are protected."
      ],
      [
        "Review my month",
        "As a user, I want to see monthly totals and category spending so I can understand my finances.",
        "Select month → view income, expense, net balance and expense breakdown."
      ],
      [
        "Manage spending",
        "As a user, I want to set a monthly spending limit and see whether I exceed it.",
        "Select month → set budget → review spending, remaining amount and usage."
      ],
      [
        "Find and export records",
        "As a user, I want to filter my history and export matching records.",
        "Search and filter history → review matches → export the same result set as CSV."
      ]
    ],
    "layers": [
      [
        "Presentation",
        "Angular",
        "Responsive transaction, category, dashboard, budget and history screens."
      ],
      [
        "Application API",
        "ASP.NET Core REST API",
        "Feature endpoints, validation and shared transaction queries."
      ],
      [
        "Persistence",
        "SQLite",
        "Category, transaction and monthly budget records."
      ],
      [
        "Deployment",
        "Docker Compose",
        "Private/local deployment with persistent Docker volume."
      ]
    ],
    "notes": [
      "Contract-first design uses synthetic mocks and shared API specifications; production uses real APIs.",
      "Separate transaction read and write endpoint classes. Reporting, budgets and history reuse ITransactionReadService (proposed interface).",
      "Financial calculations are backend-authoritative; the app is single-user, private/local, without login."
    ],
    "components": [
      [
        "Categories",
        "Category lifecycle and type compatibility."
      ],
      [
        "Transactions",
        "Persistence, commands, read-only queries and write/read endpoints."
      ],
      [
        "Reporting",
        "Calendar-month totals and expense category breakdown."
      ],
      [
        "Budgets",
        "Overall monthly limit and spending calculation."
      ],
      [
        "History & export",
        "Consistent search/filter/sort and UTF-8 CSV."
      ],
      [
        "Angular experience",
        "Feature UI, shared contracts, mock-based development and real API integration."
      ],
      [
        "Deployment",
        "SQLite persistence and private Docker Compose configuration."
      ]
    ],
    "apis": [
      [
        "Not specified",
        "Category management",
        "Create, update and delete unused categories; validate type."
      ],
      [
        "GET",
        "Transaction read",
        "Retrieve list/detail and provide reusable date/category/type queries."
      ],
      [
        "POST",
        "Transaction create",
        "Validate positive VND amount, date and compatible category."
      ],
      [
        "PUT",
        "Transaction update",
        "Apply validation and referential integrity."
      ],
      [
        "DELETE",
        "Transaction delete",
        "Remove transaction."
      ],
      [
        "Not specified",
        "Monthly reports",
        "Income, expenses, balance and category breakdown."
      ],
      [
        "Not specified",
        "Monthly budget",
        "Store one limit per month; calculate expense-only usage."
      ],
      [
        "Not specified",
        "History & CSV",
        "Shared filters, sorting, UTF-8 export and CSV safety."
      ]
    ],
    "entities": [
      {
        "name": "Category",
        "fields": [
          [
            "Identifier",
            "Not specified",
            "Stable category identity"
          ],
          [
            "Name",
            "Not specified",
            "Category name"
          ],
          [
            "Type",
            "Income or expense",
            "Category classification"
          ]
        ]
      },
      {
        "name": "Transaction",
        "fields": [
          [
            "Amount",
            "Positive integer VND",
            "Exact monetary value"
          ],
          [
            "Date",
            "Not specified",
            "Transaction date"
          ],
          [
            "Type",
            "Income or expense",
            "Must match category"
          ],
          [
            "Category",
            "Reference",
            "Existing compatible category"
          ],
          [
            "Description",
            "Optional",
            "Transaction description"
          ]
        ]
      },
      {
        "name": "Monthly budget",
        "fields": [
          [
            "Month",
            "Calendar month",
            "One budget per month"
          ],
          [
            "Limit",
            "Not specified",
            "Overall monthly spending limit"
          ]
        ]
      }
    ],
    "state": [
      "Use foreign-key integrity and atomic writes; referenced categories cannot be deleted or changed incompatibly.",
      "Budget consumption uses expense transactions only. Handle missing budgets, zero values and overspending.",
      "Persist financial data across application and container restarts."
    ],
    "relationships": [
      [
        "Category",
        "Transaction",
        "One category may be referenced by transactions; deletion protection applies."
      ]
    ]
  }
};
if(typeof module!=="undefined")module.exports=AtlasPlannedKnowledge;
