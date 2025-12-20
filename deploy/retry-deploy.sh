#!/bin/bash
# Retry Terraform deployment until capacity is available

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# Load credentials
if [ ! -f "$PROJECT_ROOT/credentials.sh" ]; then
    echo "❌ Error: credentials.sh not found!"
    exit 1
fi

source "$PROJECT_ROOT/credentials.sh"

cd "$SCRIPT_DIR/terraform"

MAX_ATTEMPTS=100
RETRY_DELAY=30  # seconds between retries

echo "🚀 Starting Terraform deployment with automatic retry"
echo "   Region: $TF_VAR_oci_region"
echo "   Shape: $TF_VAR_instance_shape"
echo "   Max attempts: $MAX_ATTEMPTS"
echo "   Retry delay: ${RETRY_DELAY}s"
echo ""

for attempt in $(seq 1 $MAX_ATTEMPTS); do
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "📍 Attempt $attempt of $MAX_ATTEMPTS"
    echo "   Time: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

    # Run terraform apply
    if terraform apply -auto-approve 2>&1 | tee "/tmp/terraform_retry_$attempt.log"; then
        echo ""
        echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
        echo "✅ SUCCESS! Infrastructure deployed successfully!"
        echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
        echo ""

        # Show outputs
        echo "📋 Deployment Information:"
        terraform output
        echo ""

        echo "🎉 Your server is being initialized (this takes ~5 minutes)"
        echo "   Then run: make ansible-deploy"
        exit 0
    else
        # Check if it was a capacity error
        if grep -q "Out of host capacity" "/tmp/terraform_retry_$attempt.log"; then
            echo ""
            echo "⏳ Capacity not available. Waiting ${RETRY_DELAY}s before retry $((attempt + 1))..."
            sleep $RETRY_DELAY
        elif grep -q "Invalid ssh public key type" "/tmp/terraform_retry_$attempt.log"; then
            echo ""
            echo "❌ SSH key format error. Please fix the SSH key and try again."
            exit 1
        else
            echo ""
            echo "❌ Deployment failed with a different error. Check the log:"
            echo "   /tmp/terraform_retry_$attempt.log"
            exit 1
        fi
    fi
done

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "❌ Maximum retry attempts reached ($MAX_ATTEMPTS)"
echo "   Capacity may be consistently unavailable."
echo "   Consider trying a different region or time."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
exit 1
